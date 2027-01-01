import unittest
from evaluate import command, paths, LIMIT


def diff(path):
    return (f"diff --git a/{path} b/{path}\nindex 9abc..123f 100644\n"
            f"--- a/{path}\n+++ b/{path}\n@@ -1 +1 @@\n-1\n+2\n").encode()


class SandboxTests(unittest.TestCase):
    def test_multi(self):
        self.assertEqual(paths(diff("a.py") + diff("src/b.py")), ["a.py", "src/b.py"])

    def test_paths(self):
        for name in ("../a", "/a", "a/.git/x", ".env", "src/tests/a.py", "test_x.py", "a\\b"):
            with self.subTest(name=name), self.assertRaises(ValueError):
                paths(diff(name))

    def test_headers(self):
        good = diff("src/a.py")
        for patch in (good + good, good + b"rename to a\n", good.replace(b"100644", b"120000"),
                      good.replace(b"+++ b/", b"+++ b/../"), good + b"x" * LIMIT):
            with self.assertRaises(ValueError):
                paths(patch)

    def test_limits(self):
        args = command("example", "sha256:example")
        for arg in ("--network=none", "--cap-drop=ALL", "--pull=never",
                    "--memory=4g", "--pids-limit=256", "--rm"):
            self.assertIn(arg, args)
        self.assertNotIn("--mount", args)
        self.assertNotIn("--privileged", args)

    def test_incomplete_or_regressing_reports_never_pass(self):
        from evaluate import verdict
        ticket = dict(fail_to_pass=1, pass_to_pass=1)
        suites = dict(FAIL_TO_PASS=dict(success=["a"], failure=[]),
                      PASS_TO_PASS=dict(success=[], failure=["b"]))
        report = dict(resolved=True, tests_status=suites)
        self.assertEqual(verdict(report, ticket), "failed")
        suites["PASS_TO_PASS"]["failure"].clear()
        with self.assertRaises(RuntimeError):
            verdict(report, ticket)
        suites["PASS_TO_PASS"]["success"].append("b")
        self.assertEqual(verdict(report, ticket), "passed")

    def test_exact_tree_before_application(self):
        script = command("example", "sha256:example")[-1]
        self.assertIn('git checkout --detach "$commit"', script)
        self.assertLess(script.index("git write-tree"), script.index("git apply"))
        self.assertNotIn("git apply", command("example", "sha256:example", True)[-1])
