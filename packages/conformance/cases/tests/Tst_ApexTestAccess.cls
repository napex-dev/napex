// variant: default
// standard: systemValidation, beforeSaveFlows, beforeTriggers, customValidation, duplicateRules, write, afterTriggers, assignmentRules, autoResponseRules, workflowRules, escalationRules, processes, afterSaveFlows, entitlements, parentSave, criteriaBasedSharing, commit, postCommit
// Whether the running user of a test run holds the permission set Sb_Conformance_Standard, which the org never assigns to it: also asked by `sf apex run test` from a project whose sfdx-project.json lists it under apexTestAccess (checked by hand, the recording is of a plain test run).
// Observations are reported through Assert.fail.
@IsTest
private class Tst_ApexTestAccess {
    @IsTest static void assigned() {
        Assert.fail('assigned ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId() AND PermissionSet.Name = 'Sb_Conformance_Standard']);
    }
}
