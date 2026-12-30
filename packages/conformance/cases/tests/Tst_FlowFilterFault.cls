@isTest
private class Tst_FlowFilterFault {
    private static String start(String flowName, String mode, String key, Object value) {
        Flow.Interview i = Flow.Interview.createInterview(flowName, new Map<String, Object>{ 'vMode' => mode, key => value });
        i.start();
        return 'ran';
    }
    private static void report(String flowName, String mode, String key, Object value) {
        String line;
        try {
            line = start(flowName, mode, key, value);
        } catch (Exception e) {
            line = e.getTypeName() + ' | ' + e.getMessage().replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X');
        }
        System.assert(false, line);
    }
    @isTest static void inIdNotId() {
        report('Sb_Filter_Ops', 'in_id', 'vList', new List<String>{ 'abc' });
    }
    @isTest static void notInIdNotId() {
        report('Sb_Filter_Ops', 'notin_id', 'vList', new List<String>{ 'abc' });
    }
    @isTest static void containsId() {
        report('Sb_Filter_Ops', 'contains_id', 'vText', 'abc');
    }
    @isTest static void containsIdNull() {
        report('Sb_Filter_Ops', 'contains_id', 'vText', null);
    }
    @isTest static void startsId() {
        report('Sb_Filter_Ops', 'starts_id', 'vText', '001');
    }
    @isTest static void endsId() {
        report('Sb_Filter_Ops', 'ends_id', 'vText', 'abc');
    }
    @isTest static void updateInIdNotId() {
        report('Sb_Filter_Ops', 'upd_idin', 'vList', new List<String>{ 'abc' });
    }
    @isTest static void inLookupNotId() {
        report('Sb_Filter_Types', 'get_link_in_vTexts', 'vTexts', new List<String>{ 'abc' });
    }
    @isTest static void containsLookup() {
        report('Sb_Filter_Types', 'get_link_contains_vText', 'vText', '001');
    }
    @isTest static void uncaughtInIdNotId() {
        start('Sb_Filter_Ops', 'in_id', 'vList', new List<String>{ 'abc' });
    }
    @isTest static void recordTriggeredIn() {
        Database.SaveResult saved = Database.insert(new Sb_FiltType__c(Name = 'rt_in', Area__c = 'abc'), false);
        System.assert(false, saved.isSuccess() ? 'saved' : saved.getErrors()[0].getStatusCode() + ' | ' + saved.getErrors()[0].getMessage().replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X'));
    }
    @isTest static void recordTriggeredInCaught() {
        insert new Sb_FiltType__c(Name = 'rt_in_caught', Area__c = 'abc');
        System.assert(false, [SELECT Description FROM Task WHERE Subject = 'filtfault'].Description.replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X'));
    }
    @isTest static void recordTriggeredContains() {
        Database.SaveResult saved = Database.insert(new Sb_FiltType__c(Name = 'rt_contains', Area__c = 'abc'), false);
        System.assert(false, saved.isSuccess() ? 'saved' : saved.getErrors()[0].getStatusCode() + ' | ' + saved.getErrors()[0].getMessage().replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X'));
    }
    @isTest static void recordTriggeredContainsCaught() {
        insert new Sb_FiltType__c(Name = 'rt_contains_caught', Area__c = 'abc');
        System.assert(false, [SELECT Description FROM Task WHERE Subject = 'filtfault'].Description.replaceAll('Error ID: [0-9-]+ \\(-?[0-9]+\\)', 'Error ID: X'));
    }
}
