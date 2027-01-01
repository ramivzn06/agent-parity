import unittest
import json
from solve import attempt, paths


class Trial(unittest.TestCase):
    def test_multiple_changes(self):
        actions = iter([{"read":"a.py"},{"read":"b.py"},
                        {"edit":"a.py","old":"False","new":"True"},
                        {"edit":"b.py","old":"False","new":"True"},{"submit":True}])
        patch = attempt("ticket", ["a.py","b.py"], lambda _: "enabled = False\n",
                        lambda _: json.dumps(next(actions)), [])
        self.assertEqual(paths(patch),["a.py","b.py"])

    def test_escape(self):
        self.assertIsNone(attempt("ticket", ["a.py"], lambda _: self.fail(),
                                  lambda _: '{"read":"../a.py"}', []))
