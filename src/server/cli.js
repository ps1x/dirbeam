import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { cac } from "cac";
import { createServer } from "./server.js";
import { unusedPort } from "./utils.js";
import { banner } from "./banner.js";
import { VERSION } from "./version.js";

const cli = cac("dirbeam");
cli
  .command("[path]", "Directory to share")
  .option("-p, --port <port>", "Port", { default: 8080 })
  .option("-h, --host <host>", "Host", { default: "0.0.0.0" })
  .option("-r, --readonly", "Disable write operations")
  .option("-a, --auth <credentials>", "Basic auth login:password")
  .option("--pin [code]", "Enable 4-digit PIN")
  .option("-o, --open", "Open browser")
  .option("--hidden, --show-hidden", "Show hidden files")
  .option("--no-qr", "Disable QR code")
  .action(async (input = ".", flags) => {
    const root = path.resolve(input);
    const stat = await fs.promises.stat(root).catch(() => null);
    if (!stat?.isDirectory()) throw new Error(`Not a directory: ${root}`);
    const requested = Number(flags.port);
    if (!Number.isInteger(requested) || requested < 1 || requested > 65535)
      throw new Error("Port must be between 1 and 65535");
    let pin = null;
    if (flags.pin !== undefined) {
      pin =
        flags.pin === true
          ? String(crypto.randomInt(0, 10000)).padStart(4, "0")
          : String(flags.pin);
      if (!/^\d{4}$/.test(pin))
        throw new Error("PIN must contain exactly 4 digits");
    }
    if (flags.auth && !flags.auth.includes(":"))
      throw new Error("Auth must use login:password format");
    const port = await unusedPort(flags.host, requested);
    const options = {
      root,
      port,
      host: flags.host,
      readonly: !!flags.readonly,
      auth: flags.auth || null,
      pin,
      hidden: !!flags.hidden,
    };
    const app = createServer(options);
    await new Promise((resolve, reject) => {
      app.listen(port, flags.host, resolve);
      app.server.once("error", reject);
    });
    if (process.stdout.isTTY) console.clear();
    const urls = await banner({ ...options, qrEnabled: flags.qr !== false });
    if (flags.open) {
      const { default: open } = await import("open");
      await open(urls.local);
    }
  });
cli.option("--help", "Display this message");
cli.option("-v, --version", "Display version number");

try {
  const parsed = cli.parse(process.argv, { run: false });
  if (parsed.options.help) cli.outputHelp();
  else if (parsed.options.version) console.log(VERSION);
  else await cli.runMatchedCommand();
} catch (error) {
  console.error(`dirbeam: ${error.message}`);
  process.exitCode = 1;
}
