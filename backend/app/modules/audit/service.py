from datetime import datetime, timezone
from uuid import uuid4


def record(state, actor, action, module):
    state["activityLog"].insert(
        0,
        {
            "id": str(uuid4()),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "actorId": actor["id"],
            "actorName": actor["name"],
            "actorRole": actor["role"],
            "actorRoleLabel": actor["role"],
            "action": action,
            "moduleName": module,
            "targetLabel": module,
            "details": "Module updated by authenticated user",
        },
    )
