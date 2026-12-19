import fs from "fs"
import copy from "rollup-plugin-copy-watch"

let modulePath
try {
    const { default: foundryPath } = await import("./foundry-path.js")
    modulePath = foundryPath()
} catch {
    modulePath = "./dist"
}
// Set by foundryvtt-test-framework, so that tests do not touch the local Foundry.
modulePath = process.env.FOUNDRY_MODULE_OUT ?? modulePath
const manifest = JSON.parse(fs.readFileSync("./module.json", "utf-8"))
const moduleId = manifest.id

console.log("Bundling " + moduleId + " to " + modulePath)

const isProduction = process.env.NODE_ENV === "production"

export default {
    input: `./modules/${moduleId}.mjs`,
    output: {
        file: `${modulePath}/modules/${moduleId}.mjs`,
        format: "es"
    },
    watch: {
        clearScreen: true
    },
    plugins: [
        copy({
            targets: [
                { src: "module.json", dest: modulePath },
                { src: "languages/*", dest: `${modulePath}/languages` },
                { src: "styles/*", dest: `${modulePath}/styles` }
            ],
            watch: isProduction ? false : ["languages/**", "styles/**", "module.json"]
        })
    ]
}
