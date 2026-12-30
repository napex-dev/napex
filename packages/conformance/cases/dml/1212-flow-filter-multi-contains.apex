List<Sb_FiltType__c> rows = new List<Sb_FiltType__c>{
    new Sb_FiltType__c(Name = 'r01', Multi__c = 'Red'),
    new Sb_FiltType__c(Name = 'r02', Multi__c = 'Dark Red'),
    new Sb_FiltType__c(Name = 'r03', Multi__c = 'Red;Green'),
    new Sb_FiltType__c(Name = 'r04', Multi__c = 'Green;Blue'),
    new Sb_FiltType__c(Name = 'r05', Multi__c = 'Red;Green;Blue'),
    new Sb_FiltType__c(Name = 'r06', Multi__c = 'Blue;Dark Red'),
    new Sb_FiltType__c(Name = 'r07'),
    new Sb_FiltType__c(Name = 'r08', Multi__c = 'Red;Dark Red'),
    new Sb_FiltType__c(Name = 'r09', Multi__c = 'a_b;100%'),
    new Sb_FiltType__c(Name = 'r10', Multi__c = 'axb')
};
insert rows;
for (Sb_FiltType__c row : [SELECT Name, Multi__c FROM Sb_FiltType__c ORDER BY Name]) System.debug(row.Name + ' stored [' + row.Multi__c + ']');
Map<String, List<String>> texts = new Map<String, List<String>>{
    'get_multi_contains_vText' => new List<String>{ 'Dark', 'Dark Red', 'Blue', 'Green;Red', 'Red;Green', 'd;D', ';', 'dARK rED', 'red;GREEN', ' Red', 'Red ', ' Red ', '%', '_', null, '', 'Green;Blue', 'Red;Blue', 'Red;Green;Blue', 'Blue;Green;Red', ';Red', 'Red;', ';Red;', ';;', 'Red;;Green', 'Red; Green', 'Red ;Green', 'Red;Red', ' ', 'Re%', 'R_d', 'a_b', 'a%b', '100%', 'ed', 'Green' },
    'get_multi_contains_vText_not' => new List<String>{ 'Dark Red', 'Blue', 'Green;Red', 'Red;Green', ';', 'dARK rED', 'red;GREEN', ' Red', 'Red ', ' Red ', null, '', 'Green;Blue', 'Red;Blue', 'Red;Green;Blue', 'Blue;Green;Red', ';Red', 'Red;', ';Red;', ';;', 'Red;;Green', 'Red; Green', 'Red ;Green', 'Red;Red', ' ', 'Green' }
};
for (String mode : new List<String>{ 'get_multi_contains_vText', 'get_multi_contains_vText_not' }) {
    for (String text : texts.get(mode)) {
        String line = (mode.endsWith('_not') ? 'not' : 'has') + ' [' + text + '] =';
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', new Map<String, Object>{ 'vMode' => mode, 'vText' => text });
            i.start();
            List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
            if (found == null) {
                line += ' null';
            } else {
                line += ' ' + found.size() + ':';
                for (SObject row : found) line += ' ' + row.get('Name');
            }
        } catch (Exception e) {
            line += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.debug(line);
    }
}
// next transaction
Map<String, List<String>> more = new Map<String, List<String>>{
    'get_multi_contains_vText' => new List<String>{ ';Green', 'Green;', ';Dark Red', 'Blue;', 'Green;Blue;', 'Red;zzz', 'zzz;Red', 'Dark;Red', ' Green;Blue ', 'DARK RED;', 'a_b;', '100%;a_b', 'a_b;100%', 'axb;', 'zzz', 'Red;\t', 'x;x' },
    'get_multi_contains_vText_not' => new List<String>{ ';Green', 'Green;', ';Dark Red', 'Blue;', 'Green;Blue;', ' Green;Blue ', 'DARK RED;', 'Red;\t' }
};
for (String mode : new List<String>{ 'get_multi_contains_vText', 'get_multi_contains_vText_not' }) {
    for (String text : more.get(mode)) {
        String line = 'more ' + (mode.endsWith('_not') ? 'not' : 'has') + ' [' + text + '] =';
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', new Map<String, Object>{ 'vMode' => mode, 'vText' => text });
            i.start();
            List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
            if (found == null) {
                line += ' null';
            } else {
                line += ' ' + found.size() + ':';
                for (SObject row : found) line += ' ' + row.get('Name');
            }
        } catch (Exception e) {
            line += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.debug(line);
    }
}
// next transaction
delete [SELECT Id FROM Sb_FiltType__c];
insert new List<Sb_FiltType__c>{
    new Sb_FiltType__c(Name = 'r07'),
    new Sb_FiltType__c(Name = 'r11', Multi__c = 'Red'),
    new Sb_FiltType__c(Name = 'r12', Multi__c = 'Grey')
};
Map<String, List<String>> later = new Map<String, List<String>>{
    'get_multi_contains_vText' => new List<String>{ 'Red', 'Green', 'Blue', 'Dark Red', 'a_b', 'axb', '100%', 'Grey', 'zzz', 'Red;Blue', 'Red;a_b', 'Blue;zzz', ';' },
    'get_multi_contains_vText_not' => new List<String>{ 'Red', 'Green', 'Blue', 'Dark Red', 'Red;Blue', 'Blue;zzz', ';' }
};
for (String mode : new List<String>{ 'get_multi_contains_vText', 'get_multi_contains_vText_not' }) {
    for (String text : later.get(mode)) {
        String line = 'later ' + (mode.endsWith('_not') ? 'not' : 'has') + ' [' + text + '] =';
        try {
            Flow.Interview i = Flow.Interview.createInterview('Sb_Filter_Types', new Map<String, Object>{ 'vMode' => mode, 'vText' => text });
            i.start();
            List<SObject> found = (List<SObject>) i.getVariableValue('vOut');
            if (found == null) {
                line += ' null';
            } else {
                line += ' ' + found.size() + ':';
                for (SObject row : found) line += ' ' + row.get('Name');
            }
        } catch (Exception e) {
            line += ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
        System.debug(line);
    }
}
