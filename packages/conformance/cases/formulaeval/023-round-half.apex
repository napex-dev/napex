// ROUND rounds half away from zero on the decimal digits, and a value under one unit of a negative scale is 0.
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
System.debug(r.eval(a, 'TEXT(ROUND(1.0049999999999, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(1.005, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(-1.0049999999999, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(-1.005, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(2.5, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(-2.5, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.5, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(-0.5, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(2.675, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(8.345, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.4999999999999999, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.00049999999999, 3))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.0005, 3))'));
System.debug(r.eval(a, 'TEXT(ROUND(1234.5, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(-1235, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(1250, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(-1250, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(1249.999999999999, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(49.99999999999, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(50, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(2 / 3, 5))'));
System.debug(r.eval(a, 'TEXT(ROUND(1 / 3 * 3, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(1.005 * 1000, 0))'));
System.debug(r.eval(a, 'TEXT(ROUND(AnnualRevenue / 8, 2))'));
System.debug(r.eval(a, 'TEXT(ROUND(123.456, 1.9))'));
System.debug(r.eval(a, 'TEXT(ROUND(5, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(4, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(9, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(14, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(15, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(99, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(100, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(150, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(-50, -2))'));
System.debug(r.eval(a, 'TEXT(ROUND(500, -3))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.05, 1))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.04, 1))'));
System.debug(r.eval(a, 'TEXT(ROUND(0.005, 1))'));
System.debug(r.eval(a, 'TEXT(ROUND(5.5, -1))'));
System.debug(r.eval(a, 'TEXT(ROUND(1234.5678, -2))'));
