import json
import unittest
from crosslab import export, parse

class Intake(unittest.TestCase):
    def setUp(self):
        self.rows=[dict(batch=r["batch"],repeat=r["repeat"],promptHash=r["promptHash"],
                   model="test",provider="anthropic",answer="[]") for r in export()]

    def test_round_trip(self):
        self.assertEqual(len(parse(map(json.dumps,self.rows))),30)

    def test_reject_duplicate_missing_mixed_or_modified(self):
        for rows in [self.rows[:-1],self.rows+[self.rows[0]],
                     self.rows[:-1]+[dict(self.rows[-1],provider="xai")],
                     self.rows[:-1]+[dict(self.rows[-1],promptHash="modified")]]:
            with self.assertRaises(ValueError):
                parse(map(json.dumps,rows))

    def test_no_answer_leaks(self):
        for row in export():
            tickets=json.loads(row["prompt"].split("\n",1)[1])
            self.assertEqual(len(tickets),10)
            for t in tickets:
                self.assertEqual(set(t),{"id","a","b","title","issue"})
