public class AccountAuditJob implements Queueable {
    private Id accountId;

    public AccountAuditJob(Id accountId) {
        this.accountId = accountId;
    }

    public void execute(QueueableContext context) {
        System.debug('audited ' + accountId);
    }
}
