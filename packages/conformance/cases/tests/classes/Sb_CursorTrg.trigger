trigger Sb_CursorTrg on Account (before insert) {
    for (Account r : Trigger.new) {
        if (r.Name == null || !r.Name.startsWith('Sbcursor')) continue;
        Database.getCursor('SELECT Id FROM Account').fetch(0, 1);
        Database.getPaginationCursor('SELECT Id FROM Account').fetchPage(0, 1);
    }
}
