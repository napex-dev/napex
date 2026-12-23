@IsTest
private class Tst_MetadataDeploy {
    public class Callback implements Metadata.DeployCallback {
        public void handleResult(Metadata.DeployResult result, Metadata.DeployCallbackContext context) {}
    }

    @IsTest
    static void enqueueInATest() {
        Metadata.DeployContainer container = new Metadata.DeployContainer();
        Metadata.CustomMetadata cm = new Metadata.CustomMetadata();
        cm.fullName = 'Sb_Setting__mdt.Probe';
        cm.label = 'Probe';
        Metadata.CustomMetadataValue v = new Metadata.CustomMetadataValue();
        v.field = 'Note__c';
        v.value = 'x';
        cm.values.add(v);
        container.addMetadata(cm);
        try {
            Metadata.Operations.enqueueDeployment(container, new Callback());
            System.assert(false, 'the deployment should be refused');
        } catch (AsyncException e) {
            System.assertEquals('x', e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest
    static void containerContents() {
        Metadata.DeployContainer container = new Metadata.DeployContainer();
        System.assertEquals(0, container.getMetadata().size());
        Metadata.CustomMetadata cm = new Metadata.CustomMetadata();
        cm.fullName = 'Sb_Setting__mdt.Probe';
        container.addMetadata(cm);
        System.assertEquals(1, container.getMetadata().size());
        System.assertEquals('x', container.getMetadata()[0].fullName + '|' + cm.values.size() + '|' + cm.label);
    }

    @IsTest
    static void deployResultFields() {
        Metadata.DeployResult r = new Metadata.DeployResult();
        System.assertEquals('x', '' + r.status + '|' + r.id + '|' + r.done + '|' + r.success + '|' + r.details + '|' + r.numberComponentsDeployed + '|' + r.errorMessage + '|' + r.errorStatusCode);
    }

    @IsTest
    static void deployResultSerialized() {
        Metadata.DeployResult r = new Metadata.DeployResult();
        r.status = Metadata.DeployStatus.Succeeded;
        Metadata.DeployMessage m = new Metadata.DeployMessage();
        m.changed = true;
        m.success = true;
        m.fullName = 'Sb_Setting__mdt.Probe';
        m.componentType = 'CustomMetadata';
        Metadata.DeployDetails d = new Metadata.DeployDetails();
        d.componentSuccesses.add(m);
        r.details = d;
        System.assertEquals('x', JSON.serialize(r));
    }

    @IsTest
    static void deployMessageDefaults() {
        Metadata.DeployMessage m = new Metadata.DeployMessage();
        Metadata.DeployDetails d = new Metadata.DeployDetails();
        System.assertEquals('x', '' + m.changed + '|' + m.success + '|' + m.fullName + '|' + m.componentType + '|' + d.componentSuccesses + '|' + d.componentFailures);
    }

    @IsTest
    static void statusValues() {
        System.assertEquals('x', String.valueOf(Metadata.DeployStatus.values()));
    }

    @IsTest
    static void callbackContext() {
        Metadata.DeployCallbackContext ctx = new Metadata.DeployCallbackContext();
        System.assertEquals('x', '' + ctx.getCallbackJobId());
        new Callback().handleResult(new Metadata.DeployResult(), ctx);
    }
}
