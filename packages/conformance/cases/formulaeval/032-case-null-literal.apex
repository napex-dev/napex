// What the NULL literal matches.
class Sb_Blank {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Blank c = new Sb_Blank();
Account a = new Account(Name = 'Acme');
System.debug(c.eval(a, 'CASE(NULL, NULL, "match", "other")'));
System.debug(c.eval(a, 'CASE(NULL, "", "match", "other")'));
System.debug(c.eval(a, 'IF(NULL = NULL, "equal", "not")'));
System.debug(c.eval(a, 'IF("" = NULL, "equal", "not")'));
