const assert = require('node:assert/strict');
module.exports = async (p) => {
  console.log(
    await p
      .evaluate(() => {
        const result = [];
        for (const id of ['flyingfox', 'cockatoo']) {
          g.setSpecies(id);
          g.call();
          g.step(150);
          result.push(g.pair.members.map((m) => m.a.state));
          g.onAction('primary-down');
          g.step(80);
          result.push(g.pair.members.map((m) => m.a.state));
          g.call();
        }
        g.setMode('life');
        g.setSpecies('possum');
        result.push(g.mode);
        return result;
      })
      .then((r) => {
        console.log(r);
        assert.deepEqual(r, [['hang', 'hang'], ['fly', 'fly'], ['perch', 'perch'], ['fly', 'fly'], 'free']);
        return 'pass';
      }),
  );
};
