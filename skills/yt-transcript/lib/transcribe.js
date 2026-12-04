/*
 * lib/transcribe.js - transcription helpers using Faster-Whisper-XXL.
 *
 * This module contains the audio transcription logic using Faster-Whisper.
 * Implements binary detection and precheck validation.
 */

const fs = require("fs");
const path = require("path");

// WHISPER_BINARY_NAME: Faster-Whisper-XXL ships one executable name per
// platform.
const WHISPER_BINARY_NAME =
  process.platform === "win32"
    ? "faster-whisper-xxl.exe"
    : "faster-whisper-xxl";

// BUNDLED_WHISPER_BIN: the copy shipped inside the skill, resolved relative to
// this module so it does not depend on the working directory.
const BUNDLED_WHISPER_BIN = path.resolve(
  __dirname,
  "..",
  "bin",
  WHISPER_BINARY_NAME
);

/*
  WHISPER_BIN_HINT: the one remedy for a missing binary. config.json is the
  only place the tool accepts a binary path from (ADR 0001: no environment
  variables, so PATH is never searched).
*/
const WHISPER_BIN_HINT =
  "Set transcriber.whisperBin in config.json to the full path.";

// WHISPER_DOWNLOAD_URL: where to get Faster-Whisper-XXL when not bundled or configured.
const WHISPER_DOWNLOAD_URL =
  "https://github.com/Purfview/whisper-standalone-win/releases";

/**
 * Find an executable on PATH.
 * @param {string} binaryName - Name of the executable (e.g., "ffmpeg")
 * @returns {string|null} Absolute path to executable, or null if not found
 */
function findOnPath(binaryName) {
  const pathDirs = (process.env.PATH || "").split(path.delimiter);
  const candidates = [binaryName];

  if (process.platform === "win32") {
    candidates.push(
      `${binaryName}.exe`,
      `${binaryName}.cmd`,
      `${binaryName}.bat`
    );
  }

  for (const dir of pathDirs) {
    for (const candidate of candidates) {
      const fullPath = path.join(dir, candidate);

      if (fs.existsSync(fullPath)) {
        return path.resolve(fullPath);
      }
    }
  }

  return null;
}

/**
 * Locate the Faster-Whisper-XXL binary.
 * Resolution order: config transcriber.whisperBin (when it names an existing
 * file) -> skill/bin/faster-whisper-xxl.exe. PATH is never consulted.
 * @param {Object} config - Configuration object with transcriber settings
 * @returns {string|Error} Absolute path to binary or Error if not found
 */
function findFasterWhisperBinary(config) {
  const { whisperBin } = config.transcriber || {};

  // 1. Explicit binary path from config

  if (whisperBin && fs.existsSync(whisperBin)) {
    return path.resolve(whisperBin);
  }

  // 2. skill/bin/faster-whisper-xxl.exe (relative to this module)

  if (fs.existsSync(BUNDLED_WHISPER_BIN)) {
    return BUNDLED_WHISPER_BIN;
  }

  // Name what was checked, so a typo in whisperBin is visible in the message
  const checked = whisperBin
    ? `transcriber.whisperBin (${whisperBin})`
    : "transcriber.whisperBin (not set)";

  return new Error(
    `Faster-Whisper-XXL binary not found. Checked ${checked} and ` +
      `${BUNDLED_WHISPER_BIN}. ${WHISPER_BIN_HINT} ` +
      `Download from: ${WHISPER_DOWNLOAD_URL}`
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

  // Validate ffmpegBin exists or is on PATH (ADR 0001 only restricts whisper
  // binary; ffmpeg stays PATH-searchable).

  const { ffmpegBin } = transcriber;

  let ffmpegPath;

  if (ffmpegBin) {
    if (!fs.existsSync(ffmpegBin)) {
      return new Error(
        `ffmpeg not found at transcriber.ffmpegBin: ${ffmpegPath}`
      );
    }

    ffmpegPath = ffmpegBin;
  } else {
    ffmpegPath = findOnPath("ffmpeg");

    if (!ffmpegPath) {
      return new Error(
        "ffmpeg not found on PATH. Install ffmpeg or set " +
          "transcriber.ffmpegBin in config.json to the full path."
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
 * @param {string} [language="auto"] - Language code or "auto" for detection
 * @returns {Object} Object with args array and output paths
 */
function buildTranscribeArgs(
  audioPath,
  outputDir,
  model,
  config,
  language = "auto"
) {
  const { keepMediaFiles } = config.transcriber || {};
  const baseName = path.basename(audioPath, path.extname(audioPath));
  const txtPath = path.join(outputDir, baseName + ".txt");
  const vttPath = path.join(outputDir, baseName + ".vtt");

  const args = [
    "--model",
    model,
    "--output_format",
    "text",
    "--output_format",
    "vtt",
    "--output_dir",
    outputDir,
    "--language",
    language,
    "--sentence",
    "--max_line_width=42",
    "--max_line_count=2",
    "--max_comma_cent=70",
    audioPath,
  ];

  if (!keepMediaFiles) {
    args.push("--delete_audio");
  }

  return { args, txtPath, vttPath };
}

/**
 * Run the transcriber binary and return output file paths with text content.
 * @param {string} binaryPath - Path to faster-whisper binary
 * @param {Object} argObj - Object with args, txtPath, vttPath from buildTranscribeArgs
 * @returns {Promise<{text: string, txtPath: string, vttPath: string, lang: string}>}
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

      // Read the .txt file content produced by --output_format text
      let text = "";

      try {
        if (fs.existsSync(argObj.txtPath)) {
          text = fs.readFileSync(argObj.txtPath, "utf8");
        }
      } catch {
        // If reading fails, text stays empty; caller can still use paths
      }

      resolve({
        text,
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
