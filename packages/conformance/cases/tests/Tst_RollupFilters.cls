// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// The roll-up filter operations of Sb_Tally__c (main/default/objects): which children each count takes, comma lists and blanks included.
// Observations are reported through Assert.fail.
@IsTest
private class Tst_RollupFilters {
    static final List<String> COUNTS = new List<String>{
        'EqList__c', 'NeList__c', 'EqQuoted__c', 'Has__c', 'HasList__c', 'HasNot__c', 'HasNotList__c', 'Starts__c', 'StartsList__c',
        'NumEqList__c', 'NumNeList__c', 'NumLt__c', 'NumLe__c', 'NumGe__c', 'DayLt__c', 'DayGe__c',
        'PickEqList__c', 'PickHas__c', 'PickStarts__c', 'FlagEq__c', 'EqBlank__c', 'NeBlank__c', 'EqSpaced__c', 'DayNe__c', 'PickNe__c'
    };

    static void observe(List<Sb_TallyKid__c> kids, List<String> names) {
        List<String> out = new List<String>();
        for (Integer i = 0; i < kids.size(); i++) {
            Sb_Tally__c t = new Sb_Tally__c(Name = 'tally' + i);
            insert t;
            kids[i].Name = 'kid';
            kids[i].Tally__c = t.Id;
            insert kids[i];
            Sb_Tally__c read = Database.query('SELECT ' + String.join(COUNTS, ', ') + ' FROM Sb_Tally__c WHERE Id = \'' + t.Id + '\'');
            List<String> taken = new List<String>();
            for (String c : COUNTS) if (read.get(c) == 1) taken.add(c.removeEnd('__c'));
            out.add(names[i] + ': ' + String.join(taken, ' '));
        }
        Assert.fail(String.join(out, ' | '));
    }

    static void texts(List<String> values) {
        List<Sb_TallyKid__c> kids = new List<Sb_TallyKid__c>();
        List<String> names = new List<String>();
        for (String v : values) {
            kids.add(new Sb_TallyKid__c(Text__c = v));
            names.add('"' + v + '"');
        }
        observe(kids, names);
    }

    @IsTest static void text() { texts(new List<String>{ 'Red', 'red', 'Blue', 'Red,Blue', 'Reddish', 'Lulu', 'Bled', 'ed,lu', ' Red', 'Green', 'Re', null }); }

    @IsTest static void textCase() { texts(new List<String>{ 'RED', 'rED', 'LU', 'ReD', 'blue', 'BLUE' }); }

    @IsTest static void number() {
        List<Sb_TallyKid__c> kids = new List<Sb_TallyKid__c>();
        List<String> names = new List<String>();
        for (Decimal v : new List<Decimal>{ 1, 2, 3, 3.01, 13, -1, 0, null }) {
            kids.add(new Sb_TallyKid__c(Num__c = v));
            names.add(String.valueOf(v));
        }
        observe(kids, names);
    }

    @IsTest static void dayPickAndFlag() {
        List<Sb_TallyKid__c> kids = new List<Sb_TallyKid__c>{
            new Sb_TallyKid__c(Day__c = Date.newInstance(2024, 3, 4)),
            new Sb_TallyKid__c(Day__c = Date.newInstance(2024, 3, 5)),
            new Sb_TallyKid__c(Day__c = Date.newInstance(2024, 5, 3)),
            new Sb_TallyKid__c(Pick__c = 'Apple', Flag__c = true),
            new Sb_TallyKid__c(Pick__c = 'Banana'),
            new Sb_TallyKid__c(Pick__c = 'Cherry'),
            new Sb_TallyKid__c(Pick__c = 'apple'),
            new Sb_TallyKid__c()
        };
        observe(kids, new List<String>{ '4 March', '5 March', '3 May', 'Apple on', 'Banana', 'Cherry', 'apple', 'empty' });
    }
}
