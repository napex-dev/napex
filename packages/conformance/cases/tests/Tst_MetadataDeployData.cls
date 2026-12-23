@IsTest
private class Tst_MetadataDeployData {
    public class Context extends Metadata.DeployCallbackContext {
        public override Id getCallbackJobId() {
            return '000000000122345';
        }
    }

    public class Callback implements Metadata.DeployCallback {
        public void handleResult(Metadata.DeployResult result, Metadata.DeployCallbackContext context) {
            throw new SeenException(String.valueOf(context.getCallbackJobId()));
        }
    }

    public class SeenException extends Exception {}

    @IsTest
    static void overriddenContext() {
        Metadata.DeployCallbackContext context = new Context();
        try {
            new Callback().handleResult(new Metadata.DeployResult(), context);
        } catch (SeenException e) {
            System.assertEquals('x', e.getMessage() + '|' + (context instanceof Context));
        }
    }

    @IsTest
    static void customMetadataDefaults() {
        Metadata.CustomMetadata cm = new Metadata.CustomMetadata();
        System.assertEquals('x', '' + cm.protected_x + '|' + cm.description + '|' + cm.label + '|' + cm.fullName + '|' + cm.values);
    }

    @IsTest
    static void customMetadataWrites() {
        Metadata.CustomMetadata cm = new Metadata.CustomMetadata();
        cm.protected_x = false;
        cm.description = 'test';
        Metadata.Metadata held = cm;
        Metadata.CustomMetadata back = (Metadata.CustomMetadata) held;
        System.assertEquals('x', '' + back.protected_x + '|' + back.description);
    }
}
