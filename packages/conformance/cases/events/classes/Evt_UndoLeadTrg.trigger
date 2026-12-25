trigger Evt_UndoLeadTrg on Lead (before update) {
    // Gated: only the case's own records.
    for (Lead r : Trigger.new) {
        if (r.LastName == null || !r.LastName.startsWith('Sbev') || !r.IsConverted) continue;
        Evt_Undo.publish(r.LastName);
        throw new NullPointerException();
    }
}
