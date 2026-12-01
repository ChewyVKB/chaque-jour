//! Chaque Jour backend: saves the learner's progress and turns French text into
//! speech with Piper (a local, offline text-to-speech engine).

use serde::Serialize;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::{Command, Stdio};
use tauri::{AppHandle, Manager};

const STATE_FILE: &str = "state.json";

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_data_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| format!("Can't create {}: {e}", dir.display()))?;
    Ok(dir)
}

// ---------- Progress ----------

#[tauri::command]
fn load_state(app: AppHandle) -> Result<Option<String>, String> {
    let path = data_dir(&app)?.join(STATE_FILE);
    if !path.exists() {
        return Ok(None);
    }
    fs::read_to_string(&path).map(Some).map_err(|e| e.to_string())
}

/// Atomic save: write a temp file, then rename over the old one.
/// Also keeps one backup per day in backups/ so a bad save can never wipe your progress.
#[tauri::command]
fn save_state(app: AppHandle, json: String, day: String) -> Result<(), String> {
    let dir = data_dir(&app)?;
    let path = dir.join(STATE_FILE);
    let tmp = dir.join("state.json.tmp");
    {
        let mut f = fs::File::create(&tmp).map_err(|e| e.to_string())?;
        f.write_all(json.as_bytes()).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
    }
    if path.exists() && day.len() == 10 {
        let backups = dir.join("backups");
        fs::create_dir_all(&backups).map_err(|e| e.to_string())?;
        let backup = backups.join(format!("state-{day}.json"));
        if !backup.exists() {
            let _ = fs::copy(&path, &backup);
            prune_backups(&backups, 30);
        }
    }
    fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

fn prune_backups(dir: &Path, keep: usize) {
    if let Ok(entries) = fs::read_dir(dir) {
        let mut files: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
        files.sort();
        if files.len() > keep {
            for f in &files[..files.len() - keep] {
                let _ = fs::remove_file(f);
            }
        }
    }
}

#[tauri::command]
fn data_location(app: AppHandle) -> Result<String, String> {
    Ok(data_dir(&app)?.display().to_string())
}

// ---------- Speech ----------

#[derive(Serialize)]
struct AudioStatus {
    available: bool,
    piper: Option<String>,
    voice: Option<String>,
    voices_dir: String,
    message: String,
}

fn find_piper() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(path) = std::env::var_os("PATH") {
        for dir in std::env::split_paths(&path) {
            candidates.push(dir.join("piper"));
        }
    }
    // Apps launched from the desktop often don't have ~/.local/bin on PATH.
    if let Some(home) = std::env::var_os("HOME") {
        candidates.push(PathBuf::from(home).join(".local/bin/piper"));
    }
    candidates.into_iter().find(|p| p.is_file())
}

fn voice_model(app: &AppHandle, voice: &str) -> Result<PathBuf, String> {
    Ok(data_dir(app)?.join("voices").join(format!("{voice}.onnx")))
}

#[tauri::command]
fn audio_status(app: AppHandle, voice: String) -> Result<AudioStatus, String> {
    let voices_dir = data_dir(&app)?.join("voices").display().to_string();
    let piper = find_piper();
    let model = voice_model(&app, &voice)?;
    let has_voice = model.is_file();
    let message = match (&piper, has_voice) {
        (Some(_), true) => "Audio ready.".to_string(),
        (None, _) => "Piper isn't installed yet. Run scripts/setup-voice.sh from the project folder.".to_string(),
        (Some(_), false) => format!("Piper is installed but the {voice} voice isn't. Run scripts/setup-voice.sh."),
    };
    Ok(AudioStatus {
        available: piper.is_some() && has_voice,
        piper: piper.map(|p| p.display().to_string()),
        voice: has_voice.then(|| model.display().to_string()),
        voices_dir,
        message,
    })
}

/// FNV-1a: a stable hash for cache file names (std's hasher can change between Rust versions).
fn fnv1a(s: &str) -> u64 {
    let mut h: u64 = 0xcbf29ce484222325;
    for b in s.as_bytes() {
        h ^= *b as u64;
        h = h.wrapping_mul(0x100000001b3);
    }
    h
}

#[tauri::command]
fn speak(app: AppHandle, text: String, voice: String, slow: bool) -> Result<tauri::ipc::Response, String> {
    let text = text.trim().to_string();
    if text.is_empty() || text.len() > 2000 {
        return Err("Nothing to say.".into());
    }
    let length_scale = if slow { "1.35" } else { "1.05" };
    let cache_dir = app.path().app_cache_dir().map_err(|e| e.to_string())?.join("audio");
    fs::create_dir_all(&cache_dir).map_err(|e| e.to_string())?;
    let wav = cache_dir.join(format!("{:016x}.wav", fnv1a(&format!("{voice}|{length_scale}|{text}"))));
    if !wav.is_file() {
        let piper = find_piper().ok_or("Piper isn't installed. Run scripts/setup-voice.sh.")?;
        let model = voice_model(&app, &voice)?;
        if !model.is_file() {
            return Err(format!("Voice not found at {}. Run scripts/setup-voice.sh.", model.display()));
        }
        let tmp = wav.with_extension("tmp.wav");
        let mut child = Command::new(piper)
            .arg("-m")
            .arg(&model)
            .arg("-f")
            .arg(&tmp)
            .arg("--length-scale")
            .arg(length_scale)
            .stdin(Stdio::piped())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .spawn()
            .map_err(|e| format!("Couldn't start Piper: {e}"))?;
        child
            .stdin
            .take()
            .ok_or("Couldn't talk to Piper")?
            .write_all(text.as_bytes())
            .map_err(|e| e.to_string())?;
        let out = child.wait_with_output().map_err(|e| e.to_string())?;
        if !out.status.success() || !tmp.is_file() {
            return Err(format!("Piper failed: {}", String::from_utf8_lossy(&out.stderr).trim()));
        }
        fs::rename(&tmp, &wav).map_err(|e| e.to_string())?;
    }
    let bytes = fs::read(&wav).map_err(|e| e.to_string())?;
    Ok(tauri::ipc::Response::new(bytes))
}

// ---------- Links ----------

/// Open an https link in the user's browser.
#[tauri::command]
fn open_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://") || url.contains(char::is_whitespace) {
        return Err("Only https links can be opened.".into());
    }
    let opener = if cfg!(target_os = "macos") { "open" } else if cfg!(target_os = "windows") { "explorer" } else { "xdg-open" };
    Command::new(opener)
        .arg(&url)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .spawn()
        .map(|_| ())
        .map_err(|e| format!("Couldn't open the link: {e}"))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(tauri_plugin_log::Builder::default().level(log::LevelFilter::Info).build())?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_state, save_state, data_location, audio_status, speak, open_url])
        .run(tauri::generate_context!())
        .expect("error while running Chaque Jour");
}

#[cfg(test)]
mod tests {
    use super::fnv1a;

    #[test]
    fn hash_is_stable() {
        assert_eq!(fnv1a(""), 0xcbf29ce484222325);
        assert_ne!(fnv1a("bonjour"), fnv1a("bonsoir"));
    }
}
