// The scratch org has no Shared Activities (it cannot be enabled through the Metadata API), so TaskRelation does not exist there.
Task t = new Task(Subject = 'T');
insert t;
System.debug([SELECT COUNT() FROM TaskRelation]);
