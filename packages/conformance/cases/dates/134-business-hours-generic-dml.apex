// DML on BusinessHours beyond the insert of one generic SObject (dates/127): update, upsert and delete of an existing row, partial saves and two rows, and whether the refused statement is counted. Rolled back.
Id plain = [SELECT Id FROM BusinessHours WHERE Name = 'Sb Plain'].Id;
Integer before = [SELECT COUNT() FROM BusinessHours];
Savepoint sp = Database.setSavepoint();
Integer s0;
Integer r0;
SObject existing() {
    SObject s = BusinessHours.SObjectType.newSObject(plain);
    s.put('Name', 'Sb Changed');
    return s;
}
SObject fresh(String name) {
    SObject s = BusinessHours.SObjectType.newSObject();
    s.put('Name', name);
    return s;
}
void mark() {
    s0 = Limits.getDmlStatements();
    r0 = Limits.getDmlRows();
}
void show(String label, Exception e) {
    System.debug(label + ': ' + (e == null ? 'accepted' : e.getTypeName() + ': ' + e.getMessage()) + ', statements=' + (Limits.getDmlStatements() - s0) + ' rows=' + (Limits.getDmlRows() - r0));
}

mark();
try { SObject s = existing(); update s; show('update', null); } catch (Exception e) { show('update', e); }
mark();
try { SObject s = existing(); upsert s; show('upsert existing', null); } catch (Exception e) { show('upsert existing', e); }
mark();
try { SObject s = fresh('Sb Dml'); upsert s; show('upsert new', null); } catch (Exception e) { show('upsert new', e); }
mark();
try { SObject s = existing(); delete s; show('delete', null); } catch (Exception e) { show('delete', e); }
mark();
try { SObject q = Database.query('SELECT Id FROM BusinessHours WHERE Id = :plain'); update q; show('update queried', null); } catch (Exception e) { show('update queried', e); }
mark();
try { Database.SaveResult r = Database.insert(fresh('Sb Dml'), false); System.debug('partial insert result ' + r.isSuccess() + ' ' + r.getErrors()); show('insert allOrNone false', null); } catch (Exception e) { show('insert allOrNone false', e); }
mark();
try { Database.SaveResult r = Database.update(existing(), false); System.debug('partial update result ' + r.isSuccess() + ' ' + r.getErrors()); show('update allOrNone false', null); } catch (Exception e) { show('update allOrNone false', e); }
mark();
try { Database.DeleteResult r = Database.delete(existing(), false); System.debug('partial delete result ' + r.isSuccess() + ' ' + r.getErrors()); show('delete allOrNone false', null); } catch (Exception e) { show('delete allOrNone false', e); }
mark();
try { insert new List<SObject>{ fresh('Sb Dml 1'), fresh('Sb Dml 2') }; show('insert two', null); } catch (Exception e) { show('insert two', e); }
mark();
try { List<Database.SaveResult> r = Database.insert(new List<SObject>{ fresh('Sb Dml 1'), fresh('Sb Dml 2') }, false); System.debug('partial two results ' + r.size()); show('insert two allOrNone false', null); } catch (Exception e) { show('insert two allOrNone false', e); }
mark();
try { insert new List<SObject>(); show('insert empty list', null); } catch (Exception e) { show('insert empty list', e); }
void results(String label, List<Database.SaveResult> all) {
    for (Database.SaveResult r : all) {
        List<String> texts = new List<String>();
        for (Database.Error e : r.getErrors()) texts.add(e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields());
        System.debug(label + ' ' + r.isSuccess() + ' id ' + (r.getId() != null) + ' ' + String.join(texts, ' ;; '));
    }
}
mark();
List<SObject> two = new List<SObject>{ fresh('Sb Dml 1'), fresh('Sb Dml 2') };
try { results('insert two partial row', Database.insert(two, false)); show('insert two partial', null); } catch (Exception e) { show('insert two partial', e); }
System.debug('after it, ids ' + (two[0].Id != null) + ' ' + (two[1].Id != null) + ', more rows ' + ([SELECT COUNT() FROM BusinessHours] - before));
mark();
try { results('update two partial row', Database.update(new List<SObject>{ existing(), fresh('Sb Dml') }, false)); show('update two partial', null); } catch (Exception e) { show('update two partial', e); }
System.debug('after it, plain name ' + [SELECT Name FROM BusinessHours WHERE Id = :plain].Name);
mark();
try { for (Database.DeleteResult r : Database.delete(new List<SObject>{ existing() }, false)) System.debug('delete list partial row ' + r.isSuccess() + ' ' + r.getErrors()); show('delete list partial', null); } catch (Exception e) { show('delete list partial', e); }
mark();
try { results('insert one in a list partial row', Database.insert(new List<SObject>{ fresh('Sb Dml') }, false)); show('insert one in a list partial', null); } catch (Exception e) { show('insert one in a list partial', e); }
mark();
try { update new List<SObject>{ existing() }; show('update one in a list', null); } catch (Exception e) { show('update one in a list', e); }
mark();
try { delete new List<SObject>{ existing() }; show('delete one in a list', null); } catch (Exception e) { show('delete one in a list', e); }
Database.rollback(sp);
System.debug('rows kept ' + ([SELECT COUNT() FROM BusinessHours] == before) + ', plain name ' + [SELECT Name FROM BusinessHours WHERE Id = :plain].Name);
