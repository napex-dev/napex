trigger Sb_UndoEdgesTrg on Sb_Formula__c (before insert) {
    for (Sb_Formula__c r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbjx')) continue;
        if (r.Name.contains(' both ')) System.abortJob(System.schedule('Sbjx job', '0 0 1 * * ?', new Sb_UndoSched(r.Name)));
        if (r.Name.contains(' setup ')) System.schedule('Sbjs refused', '0 0 1 * * ?', new Sb_UndoSched('setup refused'));
        if (r.Name.contains(' point ')) Sb_SavepointHolder.visit(r.Name);
        if (r.Name.endsWith('bad')) r.addError('refused');
    }
}
