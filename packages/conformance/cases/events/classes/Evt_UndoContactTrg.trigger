trigger Evt_UndoContactTrg on Contact (before insert) {
    // Gated: only the case's own records.
    for (Contact r : Trigger.new) {
        if (r.LastName == null || !r.LastName.startsWith('Sbev')) continue;
        Evt_Undo.publish(r.LastName);
        if (r.LastName.endsWith('bad')) r.addError('refused');
    }
}
