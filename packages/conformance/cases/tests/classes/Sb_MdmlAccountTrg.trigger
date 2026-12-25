trigger Sb_MdmlAccountTrg on Account (before insert, after insert) {
    for (Account r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbmdml')) continue;
        if (Trigger.isBefore && r.Name.endsWith('early')) r.addError('refused');
        if (Trigger.isAfter && r.Name.endsWith('late')) r.addError('refused');
    }
}
