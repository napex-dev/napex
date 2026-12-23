@IsTest
private class Tst_VfComponents {
    @IsTest
    static void builtInAController() {
        System.assertEquals('box block null true; children 0; children 2 <b> false true; label field1; unset null; null {!$Label.Sb}; btn false {tree}; select (a) 1 false; area 3; custom Name true null; typed true 0', String.join(new Sb_ComponentsCtl().built(), '; '));
    }

    @IsTest
    static void returnedByAController() {
        Component.Apex.OutputPanel panel = Sb_ComponentsCtl.panel();
        panel.childComponents.add(Sb_ComponentsCtl.panel());
        System.assertEquals(1, panel.childComponents.size());
    }

    @IsTest
    static void outsideAController() {
        Object panel = new Component.Apex.OutputPanel();
        System.assertNotEquals(null, panel);
    }
}
