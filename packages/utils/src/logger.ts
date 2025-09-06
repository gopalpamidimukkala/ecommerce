// Simple logger; you can swap for pino later.

export const log = {
    info: (...a: any[]) => console.log("[info]", ...a),
    warn: (...a: any[]) => console.log("[warn]", ...a),
    error: (...a: any[]) => console.log("[error]", ...a)
};
