import copy


def editable(actor, state, module):
    return actor["role"] == "head_pastor" or (
        actor["role"] == "full_access"
        and state["faPolicy"]["canEdit"]
        and not state["faPolicy"]["restrictedModules"].get(module, False)
    )


def offering(actor, state):
    return actor["role"] == "head_pastor" or (
        actor["role"] == "full_access"
        and not state["faPolicy"]["restrictedModules"]["offerings"]
    )


def view(actor, state, version):
    role = actor["role"]
    result = copy.deepcopy(state)
    if role not in ("head_pastor", "full_access"):
        result["people"] = []
    if role not in ("head_pastor", "full_access", "usher_entry"):
        result["attendance"] = []
        result["newcomers"] = []
    if role == "full_access" and state["faPolicy"]["restrictedModules"]["directory"]:
        result["people"] = [
            {
                **p,
                "email": "",
                "profileId": "",
                "phone": "",
                "address": "",
                "emergencyName": "",
                "emergencyPhone": "",
            }
            for p in result["people"]
        ]
    if not offering(actor, state):
        for row in result["attendance"]:
            row["offeringPln"] = 0
    if role != "head_pastor":
        result["activityLog"] = []
    return {"version": version, "data": result, "actor": actor}
