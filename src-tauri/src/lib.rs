//! Desktop shell for Dacia 1310 — Virtual Workshop.
//!
//! The web app is bundled into the executable, so the program runs fully
//! offline. The only native feature is saving captures next to the exe.

use std::fs;
use std::path::PathBuf;

use tauri::ipc::{InvokeBody, Request};

/// Folder that holds the executable (portable mode: data lives beside it).
fn exe_dir() -> Result<PathBuf, String> {
    std::env::current_exe()
        .map_err(|e| e.to_string())?
        .parent()
        .map(PathBuf::from)
        .ok_or_else(|| "executable has no parent folder".into())
}

/// Accept only plain file and folder names: no separators, no "..".
fn safe_name(raw: &str) -> Result<String, String> {
    let name = percent_decode(raw);
    let ok = !name.is_empty()
        && name.len() < 120
        && name != "."
        && name != ".."
        && name
            .chars()
            .all(|c| c.is_alphanumeric() || matches!(c, '_' | '-' | '.' | ' '));
    if ok {
        Ok(name)
    } else {
        Err(format!("invalid name: {raw}"))
    }
}

fn percent_decode(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' && i + 2 < bytes.len() {
            let hex = std::str::from_utf8(&bytes[i + 1..i + 3]).ok();
            if let Some(v) = hex.and_then(|h| u8::from_str_radix(h, 16).ok()) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(bytes[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

/// Save a PNG capture to `<exe dir>/Capturi/<version folder>/<name>`.
/// Existing files are never overwritten: a numeric suffix is added instead.
#[tauri::command]
fn save_capture(request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(data) = request.body() else {
        return Err("expected raw PNG bytes".into());
    };
    if !data.starts_with(&[0x89, b'P', b'N', b'G']) {
        return Err("not a PNG image".into());
    }
    let header = |k: &str| {
        request
            .headers()
            .get(k)
            .and_then(|v| v.to_str().ok())
            .map(str::to_owned)
            .ok_or_else(|| format!("missing header {k}"))
    };
    let name = safe_name(&header("x-file-name")?)?;
    let folder = safe_name(&header("x-folder")?)?;

    let dir = exe_dir()?.join("Capturi").join(folder);
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let (stem, ext) = name.rsplit_once('.').unwrap_or((&name, "png"));
    let mut path = dir.join(&name);
    let mut n = 2;
    while path.exists() {
        path = dir.join(format!("{stem}_{n}.{ext}"));
        n += 1;
    }
    fs::write(&path, data).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![save_capture])
        .run(tauri::generate_context!())
        .expect("error while running the application");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_path_tricks() {
        assert!(safe_name("..").is_err());
        assert!(safe_name("a/b.png").is_err());
        assert!(safe_name("a%2Fb.png").is_err());
        assert!(safe_name("..%5Cx").is_err());
        assert_eq!(safe_name("Captura_20261225.png").unwrap(), "Captura_20261225.png");
        assert_eq!(safe_name("v0.1").unwrap(), "v0.1");
    }
}
