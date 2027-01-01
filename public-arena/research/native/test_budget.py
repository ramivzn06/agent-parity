import unittest
from campaign import guard


class Budget(unittest.TestCase):
    def setUp(self):
        self.account = {"type": "chatgpt"}
        self.limits = dict(planType="pro", primary={"usedPercent": 19},
                           credits={"balance":"0", "hasCredits":False})

    def test_included(self):
        guard(self.account, self.limits)

    def test_refuse_billable_or_unverified_access(self):
        with self.assertRaises(RuntimeError):
            guard({"type":"apiKey"}, self.limits)
        for override in [dict(credits={}), dict(credits={"balance":"50","hasCredits":True}),
                         dict(planType="unknown"), dict(primary={"usedPercent":80}),
                         dict(rateLimitReachedType="weekly")]:
            with self.assertRaises(RuntimeError):
                guard(self.account, {**self.limits, **override})
