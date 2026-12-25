trigger Sb_ConvertQueryTrg on Lead (before update) {
    for (Lead r : Trigger.new) {
        if (r.LastName == null || !r.LastName.startsWith('Sbrq') || !r.IsConverted) continue;
        List<Lead> seen = [SELECT Id FROM Lead WHERE LastName LIKE 'Sbrq%'];
        List<List<SObject>> found = [FIND 'Sbrq' IN ALL FIELDS RETURNING Lead(Id)];
        if (r.LastName.endsWith('bad')) r.addError('refused');
        if (r.LastName.endsWith('thrown')) throw new Sb_ConvertException('refused ' + r.LastName);
    }
}
