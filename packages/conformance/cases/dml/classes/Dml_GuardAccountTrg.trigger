trigger Dml_GuardAccountTrg on Account (before delete, after delete, before update, after update) {
    if (Dml_Guard.refuse != null) Dml_Guard.run(Trigger.isDelete ? Trigger.old : Trigger.new);
}
