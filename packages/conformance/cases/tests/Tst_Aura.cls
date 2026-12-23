@IsTest
private class Tst_Aura {
    @IsTest
    static void messageFromConstructor() {
        AuraHandledException e = new AuraHandledException('boom');
        System.assertEquals('Script-thrown exception', e.getMessage());
    }

    @IsTest
    static void setMessage() {
        AuraHandledException e = new AuraHandledException('boom');
        e.setMessage('changed');
        System.assertEquals('changed', e.getMessage());
        try {
            e.setMessage(null);
            System.assert(false, 'no exception');
        } catch (NullPointerException ex) {
            System.assertEquals('Argument 1 cannot be null', ex.getMessage());
        }
        System.assertEquals('changed', e.getMessage());
    }

    @IsTest
    static void nullAndEmptyMessage() {
        System.assertEquals('Script-thrown exception', new AuraHandledException(null).getMessage());
        System.assertEquals('Script-thrown exception', new AuraHandledException('').getMessage());
    }

    @IsTest
    static void typeAndToString() {
        AuraHandledException e = new AuraHandledException('boom');
        System.assertEquals('System.AuraHandledException', e.getTypeName());
        e.setMessage('m');
        System.assertEquals('System.AuraHandledException: m', e.toString());
    }

    @IsTest
    static void thrownAndCaught() {
        try {
            throw new AuraHandledException('thrown');
        } catch (AuraHandledException e) {
            System.assertEquals('Script-thrown exception', e.getMessage());
            System.assertEquals(null, e.getCause());
        }
    }

    @IsTest
    static void causeCanBeSet() {
        AuraHandledException e = new AuraHandledException('top');
        e.initCause(new IllegalArgumentException('inner'));
        System.assertEquals('inner', e.getCause().getMessage());
    }
}
