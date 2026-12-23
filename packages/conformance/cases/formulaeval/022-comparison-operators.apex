class Sb_Cmp {
    String eval(Account a, String text) {
        try {
            Object v = Formula.builder().withType(Account.class).withReturnType(FormulaEval.FormulaReturnType.BOOLEAN).withFormula(text).build().evaluate(a);
            return text + ' = ' + v;
        } catch (Exception e) {
            return text + ' threw ' + e.getTypeName() + ': ' + e.getMessage();
        }
    }
}
Sb_Cmp c = new Sb_Cmp();
Account a = new Account(Name = 'Acme', NumberOfEmployees = 7);
Account blank = new Account();
for (String op : new List<String>{ '<', '<=', '>', '>=' }) {
    System.debug(c.eval(a, '\'a\' ' + op + ' \'a\''));
    System.debug(c.eval(a, '\'a\' ' + op + ' \'b\''));
    System.debug(c.eval(a, '\'b\' ' + op + ' \'a\''));
    System.debug(c.eval(a, '2 ' + op + ' 2'));
    System.debug(c.eval(a, '2 ' + op + ' 3'));
    System.debug(c.eval(a, '3 ' + op + ' 2'));
    System.debug(c.eval(a, 'DATE(2024, 1, 1) ' + op + ' DATE(2024, 1, 1)'));
    System.debug(c.eval(a, 'DATE(2024, 1, 1) ' + op + ' DATE(2024, 1, 2)'));
    System.debug(c.eval(a, 'DATE(2024, 1, 2) ' + op + ' DATE(2024, 1, 1)'));
    System.debug(c.eval(a, 'DATETIMEVALUE(\'2024-01-01 10:00:00\') ' + op + ' DATETIMEVALUE(\'2024-01-01 10:00:00\')'));
    System.debug(c.eval(a, 'NumberOfEmployees ' + op + ' 7'));
    System.debug(c.eval(a, 'Name ' + op + ' \'Acme\''));
    System.debug(c.eval(blank, 'NumberOfEmployees ' + op + ' 7'));
    System.debug(c.eval(blank, 'Name ' + op + ' \'Acme\''));
    System.debug(c.eval(blank, 'DATEVALUE(CreatedDate) ' + op + ' DATE(2024, 1, 1)'));
}
