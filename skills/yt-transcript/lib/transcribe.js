/*
 * lib/transcribe.js - transcription helpers using Faster-Whisper-XXL.
 *
 * This module contains the audio transcription logic using Faster-Whisper.
 * Implements binary detection and precheck validation.
 */

const fs = require("fs");
const path = require("path");

/**
 * Locate the Faster-Whisper-XXL binary based on config.
 * Search order: config transcriber.whisperBin -> PATH -> skill/bin/faster-whisper-xxl.exe
 * @param {Object} config - Configuration object with transcriber settings
 * @returns {string|Error} Absolute path to binary or Error if not found
 */
function findFasterWhisperBinary(config) {
  const { whisperBin } = config.transcriber || {};

  // 1. Explicit binary path from config

  if (whisperBin && fs.existsSync(whisperBin)) {
    return path.resolve(whisperBin);
  }

  // 2. Search PATH for faster-whisper-xxl

  const pathDirs = (process.env.PATH || "").split(path.delimiter);

  const binaryName =
    process.platform === "win32"
      ? "faster-whisper-xxl.exe"
      : "faster-whisper-xxl";

  for (const dir of pathDirs) {
    const candidate = path.join(dir, binaryName);

    if (fs.existsSync(candidate)) {
      return path.resolve(candidate);
    }
  }

  // 3. skill/bin/faster-whisper-xxl.exe (relative to this module)

  const skillBin = path.resolve(__dirname, "..", "bin", binaryName);

  if (fs.existsSync(skillBin)) {
    return skillBin;
  }

  // Build searched locations for error message
  const searched = [
    whisperBin
      ? `config whisperBin: ${whisperBin}`
      : "config whisperBin: (not set)",
    ...pathDirs.map((d) => `PATH: ${path.join(d, binaryName)}`),
    `skill/bin: ${skillBin}`,
  ];

  return new Error(
    `Faster-Whisper-XXL binary not found. Searched:\n  ${searched.join("\n  ")}\n` +
      `Set transcriber.whisperBin in config.json to the full path.`
  );
}

/**
 * Pre-check transcription dependencies.
 * Validates: whisperBin exists and executable, ffmpegBin exists or in PATH,
 * model in knownModels, whisper name is "Faster-Whisper-XXL".
 * Does NOT invoke binary during precheck (file existence only).
 * @param {Object} config - Configuration object
 * @returns {void|Error} undefined if OK, Error if precheck fails
 */
function precheck(config) {
  const { transcriber } = config || {};

  if (!transcriber) {
    return new Error("Missing transcriber config object");
  }

  // Validate whisper name

  if (transcriber.whisper !== "Faster-Whisper-XXL") {
    return new Error(
      `Invalid transcriber.whisper: "${transcriber.whisper}". Must be "Faster-Whisper-XXL"`
    );
  }

  // Validate model in knownModels

  const { model, knownModels } = transcriber;

  if (model && knownModels && !knownModels.includes(model)) {
    return new Error(
      `Invalid transcriber.model: "${model}". Must be one of: ${knownModels.join(", ")}`
    );
  }

  // Validate whisperBin exists and is executable (file existence only, no invocation)

  const binaryResult = findFasterWhisperBinary(config);

  if (binaryResult instanceof Error) {
    return binaryResult;
  }

  const whisperBinPath = binaryResult;

  try {
    fs.accessSync(whisperBinPath, fs.constants.X_OK);
  } catch {
    return new Error(
      `Faster-Whisper-XXL binary not executable: ${whisperBinPath}`
    );
  }

  // Validate ffmpegBin exists or in PATH (file existence only)

  const { ffmpegBin } = transcriber;
  const ffmpeg = ffmpegBin || "ffmpeg";
  let ffmpegPath;

  if (path.isAbsolute(ffmpeg)) {
    ffmpegPath = ffmpeg;

    if (!fs.existsSync(ffmpegPath)) {
      return new Error(
        `ffmpeg not found at transcriber.ffmpegBin: ${ffmpegPath}`
      );
    }
  } else {
    // Search PATH
    const pathDirs = (process.env.PATH || "").split(path.delimiter);
    const ffmpegName = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
    let found = false;

    for (const dir of pathDirs) {
      const candidate = path.join(dir, ffmpegName);

      if (fs.existsSync(candidate)) {
        ffmpegPath = candidate;
        found = true;
        break;
      }
    }

    if (!found) {
      return new Error(
        `ffmpeg not found in PATH. Set transcriber.ffmpegBin in config.json to the full path.`
      );
    }
  }

  try {
    fs.accessSync(ffmpegPath, fs.constants.X_OK);
  } catch {
    return new Error(`ffmpeg not executable: ${ffmpegPath}`);
  }

  return undefined;
}

/**
 * Build argument list for the transcriber binary.
 * @param {string} audioPath - Path to audio file
 * @param {string} outputDir - Output directory for transcript files
 * @param {string} model - Whisper model name
 * @param {Object} config - Configuration object
 * @returns {Object} Object with args array and output paths
 */
function buildTranscribeArgs(audioPath, outputDir, model, config) {
  const { keepMediaFiles } = config.transcriber || {};
  const baseName = path.basename(audioPath, path.extname(audioPath));
  const txtPath = path.join(outputDir, baseName + ".txt");
  const vttPath = path.join(outputDir, baseName + ".vtt");

  const args = [
    "--model",
    model,
    "--output_format",
    "vtt",
    "--output_dir",
    outputDir,
    "--language",
    "auto",
    audioPath,
  ];

  if (!keepMediaFiles) {
    args.push("--delete_audio");
  }

  return { args, txtPath, vttPath };
}

/**
 * Run the transcriber binary and return output file paths.
 * @param {string} binaryPath - Path to faster-whisper binary
 * @param {Object} argObj - Object with args, txtPath, vttPath from buildTranscribeArgs
 * @returns {Promise<{textPath: string, vttPath: string, lang: string}>}
 */
async function runTranscriber(binaryPath, argObj) {
  return new Promise((resolve, reject) => {
    const proc = require("child_process").spawn(binaryPath, argObj.args, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => (stdout += d.toString()));
    proc.stderr.on("data", (d) => (stderr += d.toString()));

    proc.on("close", (code) => {
      if (code !== 0) {
        reject(
          new Error(`Transcriber exited with code ${code}: ${stderr.trim()}`)
        );

        return;
      }

      // Parse detected language from stdout
      // Faster-Whisper-XXL outputs detected language to stdout, e.g. "Detected language: en"
      let lang = "auto";
      const langMatch = stdout.match(/[Dd]etected language[:\s]+([a-z]{2})/i);

      if (langMatch) {
        lang = langMatch[1].toLowerCase();
      }

      resolve({
        txtPath: argObj.txtPath,
        vttPath: argObj.vttPath,
        lang,
      });
    });

    proc.on("error", (err) => reject(err));
  });
}

module.exports = {
  findFasterWhisperBinary,
  precheck,
  buildTranscribeArgs,
  runTranscriber,
};
