// A number literal with more digits than a double holds keeps every one.
class Sb_Round {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.STRING).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Round r = new Sb_Round();
Account a = new Account(Name = 'Acme', AnnualRevenue = 1.00);
System.debug(r.eval(a, 'TEXT(ROUND(0.49999999999999999999, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(1.00499999999999999999, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(100000000000000.005, 2))'));
