import os
from pathlib import Path
import subprocess as sp
import tempfile
import unittest

from evaluate import evaluate, snapshots


class Fixture(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

        def git(*args):
            return sp.check_output(["git", "-c", "user.name=Fixture", "-c",
                                    "user.email=fixture@example.invalid", "-c",
                                    "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null",
                                    *args], cwd=self.root)
        git("init", "--quiet")
        self.allowed = {"a", "b"}
        for path in self.allowed:
            (self.root / path).write_text("old\n")
        git("add", ".")
        git("commit", "-qm", "fixture")
        for path in self.allowed:
            (self.root / path).write_text("new\n")
        self.patch = git("diff")
        git("restore", "a", "b")

    def test_scoped(self):
        _, _, count = snapshots(self.root, self.patch, self.allowed)
        self.assertEqual(count, 2)
        self.assertEqual((self.root / "a").read_text(), "old\n")
        with self.assertRaises(ValueError):
            snapshots(self.root, self.patch, {"a"})

    def test_dirty(self):
        (self.root / "a").write_text("changed")
        with self.assertRaises(ValueError):
            snapshots(self.root, self.patch, self.allowed)

    @unittest.skipUnless(os.getenv("PARITY_PRIVATE_IMAGE"), "requires a local trusted image")
    def test_docker(self):
        for command, status in [("test -s b", "passed"), ("grep -qx old b", "failed")]:
            result = evaluate(self.root, self.patch, self.allowed,
                              os.environ["PARITY_PRIVATE_IMAGE"], "grep -qx new a", command)
            self.assertEqual(result["status"], status)
            self.assertEqual(set(result), {"status", "files_changed", "baseline", "candidate"})
