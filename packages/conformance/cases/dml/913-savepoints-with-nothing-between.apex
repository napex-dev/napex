// Two savepoints with no change between them: releasing or rolling back one, then using the other.
void attempt(String step, Savepoint sp, Boolean release) {
    try {
        if (release) Database.releaseSavepoint(sp);
        else Database.rollback(sp);
        System.debug(step + ': ok');
    } catch (Exception e) {
        System.debug(step + ': ' + e.getTypeName() + ' ' + e.getMessage());
    }
}
Savepoint a = Database.setSavepoint();
Savepoint b = Database.setSavepoint();
attempt('release second', b, true);
attempt('then roll back first', a, false);
attempt('then roll back second', b, false);

a = Database.setSavepoint();
b = Database.setSavepoint();
attempt('release first', a, true);
attempt('then roll back second', b, false);
attempt('then release second', b, true);

a = Database.setSavepoint();
b = Database.setSavepoint();
attempt('roll back second', b, false);
attempt('then release first', a, true);

a = Database.setSavepoint();
b = Database.setSavepoint();
attempt('roll back first', a, false);
attempt('then roll back second', b, false);
attempt('then release second', b, true);

a = Database.setSavepoint();
b = Database.setSavepoint();
insert new Account(Name = 'Sb after both');
attempt('roll back second after an insert', b, false);
System.debug([SELECT COUNT() FROM Account WHERE Name = 'Sb after both']);
attempt('roll back first', a, false);
attempt('second again', b, false);
