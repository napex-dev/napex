trigger Sb_SigAccountTrg on Account (before insert) {
    String signature;
    for (Account r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbdsig')) continue;
        signature = r.Name.substringBefore(' ');
        if (r.Name.endsWith('bad')) r.addError('refused');
    }
    if (signature != null) {
        AsyncOptions options = new AsyncOptions();
        options.DuplicateSignature = new System.QueueableDuplicateSignature.Builder().addString(signature).build();
        System.enqueueJob(new Sb_SigJob('trigger ' + Trigger.new.size()), options);
    }
}
