// The DML a trigger makes itself, on an object with validation rules (case triggers/020): Trg_Handler calls it after insert in the modes that start with `rule`.
public class Trg_RuleDml {
    public static void run(String mode, String code) {
        // Active and Fixed without a rate fails the rule Needs_Rate.
        Sb_Rule__c passes = new Sb_Rule__c(Name = 'from ' + code, Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed', Rate__c = 1);
        Sb_Rule__c fails = new Sb_Rule__c(Name = 'from ' + code, Req__c = 'x', ReqPick__c = 'One', Status__c = 'Active', Kind__c = 'Fixed');
        if (mode == 'rulePasses') insert passes;
        if (mode == 'ruleResult') {
            for (Database.SaveResult r : Database.insert(new List<Sb_Rule__c>{ fails, passes }, false)) {
                System.debug('in trigger ' + r.isSuccess() + ' ' + (r.isSuccess() ? '' : r.getErrors()[0].getStatusCode() + ' | ' + r.getErrors()[0].getMessage() + ' | ' + r.getErrors()[0].getFields()));
            }
        }
        if (mode == 'ruleCaught') {
            try { insert new List<Sb_Rule__c>{ passes, fails }; }
            catch (DmlException e) { System.debug('in trigger ' + e.getDmlIndex(0) + ' ' + e.getDmlType(0) + ' | ' + e.getMessage()); }
        }
        if (mode == 'ruleThrows') insert fails;
    }
}
