from typing import Any

MODULES = {
    "people": "directory",
    "weeklyServices": "plansAndNotices",
    "attendance": "attendance",
    "newcomers": "newcomers",
    "plansByYear": "plansAndNotices",
    "rosters": "rosters",
    "faPolicy": "policy",
}
COUNTS = [
    "adultMale",
    "adultFemale",
    "youthBoys",
    "youthGirls",
    "childrenBoys",
    "childrenGirls",
    "visitorMale",
    "visitorFemale",
]
DEFAULT: dict[str, Any] = dict(
    people=[],
    weeklyServices=[
        {
            "id": "ws1",
            "name": "Sunday Worship Service",
            "schedule": "09:30 AM – 12:00 PM",
        },
        {
            "id": "ws2",
            "name": "Midweek Koinonia / Home Caring",
            "schedule": "Wednesdays • 18:30",
        },
        {
            "id": "ws3",
            "name": "Thursday Revival & Evangelism Training",
            "schedule": "Thursdays • 18:30",
        },
    ],
    attendance=[],
    newcomers=[],
    plansByYear={},
    rosters=[],
    faPolicy={
        "canEdit": False,
        "restrictedModules": {
            "directory": True,
            "offerings": False,
            "rosters": False,
            "plansAndNotices": False,
            "attendance": False,
            "newcomers": False,
        },
    },
    activityLog=[],
)
