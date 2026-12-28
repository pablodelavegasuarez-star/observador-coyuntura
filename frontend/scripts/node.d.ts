// The only parts of Node.js that the scripts use, with the signatures of
// https://nodejs.org/api/fs.html#promises-api and
// https://nodejs.org/api/process.html. They avoid adding @types/node for four
// functions; if a script needs more, propose that dependency instead.

declare class URL {
  constructor(input: string, base: string);
}

interface ImportMeta {
  readonly url: string;
}

declare const process: {
  readonly argv: readonly string[];
  readonly stderr: { write(text: string): boolean };
  exitCode: number | undefined;
};

declare module "node:fs/promises" {
  export function readFile(path: URL, encoding: "utf8"): Promise<string>;
  export function writeFile(
    path: URL,
    data: string,
    encoding: "utf8",
  ): Promise<void>;
}
