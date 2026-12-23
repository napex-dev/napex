class Sb_Pick {
    String f(List<Object> a) { return 'object'; }
    String f(List<SObject> a) { return 'sobject'; }
    String g(List<Object> a) { return 'object'; }
    String g(List<Account> a) { return 'account'; }
    String h(List<SObject> a) { return 'sobject'; }
    String h(List<Account> a) { return 'account'; }
    String run() {
        return 'f(List<Account>) ' + f(new List<Account>()) + ' | f(List<SObject>) ' + f(new List<SObject>()) + ' | f(List<Contact>) ' + f(new List<Contact>()) + ' | f(List<String>) ' + f(new List<String>()) + ' | f(List<Object>) ' + f(new List<Object>())
            + ' | g(List<Account>) ' + g(new List<Account>()) + ' | g(List<SObject>) ' + g(new List<SObject>())
            + ' | h(List<Account>) ' + h(new List<Account>()) + ' | h(List<SObject>) ' + h(new List<SObject>());
    }
}
System.debug(new Sb_Pick().run());
