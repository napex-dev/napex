global class Sb_Uninstaller implements UninstallHandler {
    public static String seen;

    global void onUninstall(UninstallContext context) {
        seen = (context.organizationId() == UserInfo.getOrganizationId()) + ' ' + (context.uninstallerId() == UserInfo.getUserId());
        insert as system new Account(Name = 'Sb uninstalled');
    }
}
