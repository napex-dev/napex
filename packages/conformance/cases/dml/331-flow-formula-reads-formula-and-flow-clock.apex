// A flow formula that reads another formula, and $Flow.CurrentDate / $Flow.CurrentDateTime: today is the date in the running user's time zone, now is an instant.
List<String> out = new List<String>();
insert new Sb_Flow__c(Name = 'withnote', Mode__c = 'clock', Note__c = 'x1');
insert new Sb_Flow__c(Name = 'nonote', Mode__c = 'clock');
List<Task> tasks = [SELECT Subject, Description FROM Task ORDER BY Subject];
for (Task t : tasks) out.add('A task ' + t.Subject);
String tz = UserInfo.getTimeZone().getID();
String userToday = Datetime.now().format('yyyy-MM-dd', tz);
String utcToday = Datetime.now().formatGmt('yyyy-MM-dd');
for (Task t : tasks) {
    List<String> parts = t.Description.split('\\|');
    out.add('B CurrentDate is the date in the user time zone: ' + (parts[0] == userToday));
    out.add('C CurrentDate has ten characters: ' + (parts[0].length() == 10));
    out.add('D CurrentDateTime is on the UTC date: ' + parts[1].startsWith(utcToday) + ', length ' + parts[1].length() + ', ends ' + parts[1].right(1));
}
for (String s : out) System.debug(s);
