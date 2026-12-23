// A Task with Status null and a ContentVersion with no VersionData are refused by the platform, not only by the required check: what the org says when another required field is missing too.
List<String> out = new List<String>();
List<Task> tasks = new List<Task>{
    new Task(Subject = 'a', Status = null),
    new Task(Subject = 'b', Status = null, Priority = null),
    new Task(Subject = 'c', Priority = null)
};
List<Database.SaveResult> t = Database.insert(tasks, false);
for (Integer i = 0; i < t.size(); i++) {
    out.add('task ' + tasks[i].Subject + ': ' + t[i].isSuccess() + (t[i].isSuccess() ? '' : ' ' + describe(t[i].getErrors())));
}
// Every combination of Title, PathOnClient and VersionData, one insert each.
for (Integer bits = 0; bits < 8; bits++) {
    ContentVersion cv = new ContentVersion();
    if ((bits & 1) != 0) cv.Title = 'Named';
    if ((bits & 2) != 0) cv.PathOnClient = 'folder/file.txt';
    if ((bits & 4) != 0) cv.VersionData = Blob.valueOf('x');
    Database.SaveResult r = Database.insert(cv, false);
    String shape = 'title=' + ((bits & 1) != 0) + ' path=' + ((bits & 2) != 0) + ' data=' + ((bits & 4) != 0);
    if (r.isSuccess()) {
        ContentVersion back = [SELECT Title, PathOnClient FROM ContentVersion WHERE Id = :cv.Id];
        out.add('version ' + shape + ': saved, title ' + back.Title + ', path ' + back.PathOnClient);
    } else {
        out.add('version ' + shape + ': ' + describe(r.getErrors()));
    }
}
for (String s : out) System.debug(s);

String describe(List<Database.Error> errors) {
    List<String> parts = new List<String>();
    for (Database.Error e : errors) parts.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
    return errors.size() + ' error(s): ' + String.join(parts, ' ;; ');
}
