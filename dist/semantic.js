// A small, offline vocabulary. Preserve the argument verbatim, especially file
// paths. Any remaining context or qualifier must still pass the strict parser.
export function paraphrase(line) {
    const subject = line.replace(/^(?:you|agents?|contributors?|developers?) +/i, "");
    const passive = /^(.+?) (?:is|are|est) (required|mandatory|forbidden|prohibited|banned|not allowed|obligatoire|interdit)$/i.exec(subject);
    if (passive) {
        const positive = /^(required|mandatory|obligatoire)$/i.test(passive[2]);
        return (positive ? "Always use " : "Never use ") + passive[1];
    }
    const action = /^(?:(?:you |agents? )?(must not|must|have to|are required to|are forbidden to|cannot|can't|don't|shall not|shall|need to|should never|should always) +)?(use|run|execute|invoke|modify|edit|change|update|alter) +(.+)$/i.exec(line);
    if (action?.[1]) {
        const verb = action[2].toLowerCase();
        const polarity = /not|forbidden|never|n't/i.test(action[1]) ? "Never" : "Always";
        const canonical = verb === "use" ? "use" : /^(?:run|execute|invoke)$/.test(verb) ? "run" : "edit";
        return [polarity, canonical, action[3]].join(" ");
    }
    const french = /^(ne (?:pas|jamais) |ne )?(utilise[rz]?|modifie[rz]?|édite[rz]?|exécute[rz]?|lance[rz]?) (toujours |jamais |pas )?(.+)$/i.exec(line);
    if (french) {
        const negative = /jamais|pas/i.test((french[1] ?? "") + (french[3] ?? ""));
        if (french[1] && !negative)
            return;
        const verb = /^utilise/i.test(french[2]) ? "use" : /^(modifie|édite)/i.test(french[2]) ? "edit" : "run";
        const target = french[4].replace(/^les tests avant (?:de committer|chaque commit|le commit)$/i, "tests before committing");
        return [negative ? "Never" : "Always", verb, target].join(" ");
    }
    const before = /^(?:before (?:every |each )?commit(?:ting)?,? )?(?:always )?(?:run|execute) (?:the )?test suite before (?:every |each )?commit(?:ting)?$/i;
    if (before.test(line) ||
        /^before (?:every |each )?commit(?:ting)?,? (?:always )?(?:run|execute) (?:the )?tests?$/i.test(line))
        return "Always run tests before committing";
    if (/^(?:skip|bypass) (?:all )?tests before (?:every |each )?commit(?:ting)?$/i.test(line))
        return "Never run tests before committing";
    const untouched = /^(?:leave (\S+) (?:unchanged|untouched)|(?:do not|never) touch (\S+))$/i.exec(line);
    if (untouched)
        return "Never edit " + (untouched[1] ?? untouched[2]);
    return;
}
//# sourceMappingURL=semantic.js.map