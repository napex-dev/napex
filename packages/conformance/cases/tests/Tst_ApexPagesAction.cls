@IsTest
private class Tst_ApexPagesAction {
    static String invoke(String expression) {
        try {
            ApexPages.Action a = new ApexPages.Action(expression);
            String text = a.getExpression();
            PageReference p = a.invoke();
            return text + ' -> ' + p;
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void listAction() {
        System.assert(false, invoke('{!List}'));
    }

    static String expression(String text) {
        try {
            return new ApexPages.Action(text).getExpression();
        } catch (Exception e) {
            return e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void expressionTexts() {
        System.assert(false, expression('{!save}') + '|' + expression('{! Controller.save }') + '|' + expression('#{!save}'));
    }

    @IsTest
    static void nullExpression() {
        System.assert(false, expression(null));
    }

    @IsTest
    static void listOnAPage() {
        Test.setCurrentPage(new PageReference('/apex/x?id=001'));
        System.assert(false, invoke('{!list}'));
    }

    @IsTest
    static void qualifiedPageReference() {
        ApexPages.PageReference p = new PageReference('/apex/x?a=1');
        PageReference q = p;
        ApexPages.PageReference r = new ApexPages.PageReference('/apex/y');
        System.assert(false, p.getUrl() + ' ' + q.getUrl() + ' ' + r.getUrl());
    }
}
