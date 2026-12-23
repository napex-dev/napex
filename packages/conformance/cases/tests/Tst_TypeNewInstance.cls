@IsTest
private class Tst_TypeNewInstance {
    static String make(String name) {
        try {
            Object o = Type.forName(name).newInstance();
            return name + ' ok ' + (o != null);
        } catch (Exception e) {
            return name + ' ' + e.getTypeName() + ' ' + e.getMessage();
        }
    }

    @IsTest
    static void topLevelArgsOnly() {
        System.assert(false, make('Sb_NiTop'));
    }

    @IsTest
    static void argsOnly() {
        System.assert(false, make('Sb_NiShapes.ArgsOnly'));
    }

    @IsTest
    static void argsAndNone() {
        Sb_NiShapes.ArgsAndNone o = (Sb_NiShapes.ArgsAndNone) Type.forName('Sb_NiShapes.ArgsAndNone').newInstance();
        System.assert(false, o.made);
    }

    @IsTest
    static void privateNone() {
        System.assert(false, make('Sb_NiShapes.PrivateNone'));
    }

    @IsTest
    static void noneDeclared() {
        System.assert(false, make('Sb_NiShapes.NoneDeclared'));
    }

    @IsTest
    static void abstractClass() {
        System.assert(false, make('Sb_NiShapes.Shape'));
    }

    @IsTest
    static void interfaceType() {
        System.assert(false, make('Sb_NiShapes.Named'));
    }

    @IsTest
    static void enumType() {
        System.assert(false, make('Sb_NiShapes.Colour'));
    }

    @IsTest
    static void childArgsOnly() {
        System.assert(false, make('Sb_NiShapes.Child'));
    }

    @IsTest
    static void uncaught() {
        Type.forName('Sb_NiTop').newInstance();
    }
}
