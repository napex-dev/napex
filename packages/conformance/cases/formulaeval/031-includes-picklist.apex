// INCLUDES refuses a single-select picklist.
class Sb_Inc {
    String eval(Sb_Changed__c a, String text) {
        try {
            Object v = Formula.builder().withType(Sb_Changed__c.class).withReturnType(FormulaEval.FormulaReturnType.BOOLEAN).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Inc c = new Sb_Inc();
Sb_Changed__c a = new Sb_Changed__c(Name = 'A', Multi__c = 'Red;Blue', Pick__c = 'Go');
Sb_Changed__c blank = new Sb_Changed__c();
System.debug(c.eval(a, 'INCLUDES(Pick__c, "Go")'));
