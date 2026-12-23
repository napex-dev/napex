# SObject values are objects that carry their describe; field errors are certain only for a mirror that sees every field

`new Account(Name = 'x')` gives an **SObject value**: an ordinary `Ref` object (docs/adr/0004) whose type is the SObject's name and whose native slot holds an `SObjectState`. The state has the object's describe from the mirror, the fields that were set, and the parent records set through a relationship name. The plugin API owns that shape (`newSObject`, `sobjectOf`, `findField`...), as it owns `System.Type` values, because the runtime creates SObjects itself and handles field access, which is syntax. The stdlib's native class `SObject` gives every SObject value its methods: `get`, `put`, `getSObjectType`, `toString`, `equals`, `hashCode`.

What the org does, from cases `sobjects/001`–`035`:

- Fields are stored in the order they were first set, and print in that order: `Account:{Name=Acme, NumberOfEmployees=12}`. A field set to null stays (`Account:{Name=null}`). Parent records are not printed.
- Field names are case-insensitive and keep the describe's spelling.
- A field's value has the field's Apex type: number fields are Decimal, so `Amount = 5` prints `5`.
- An unset field and `Id` before insert are null.
- Two SObjects are equal when they have the same type and the same field values. Strings compare case-sensitively. `===` is identity. Sets and Map keys use this equality.
- `c.Account.Name` is null when `c.Account` is null, at any depth. Assigning through a null parent, or reading a field of a null variable, throws NullPointerException.
- `get` and `put` with a field the object lacks throw `SObjectException: Invalid field Foo__c for Account`. `put` returns the previous value.
- Compile errors: `Field does not exist: Foo__c on Account` in `new`, `Variable does not exist: Foo__c` after a dot, `Field is not writeable: Account.IsDeleted` for a field that is neither createable nor updateable (`Id` is writeable), and `Illegal assignment` for a value of the wrong type.

The runtime and the checker reach the describes through `OrgTypes.sobject(name)`. `MirrorStore` and `orgTypes(project)` provide it; conformance cases use the scratch org's mirror.

## Field errors and the building user's field-level security

The describe leaves out fields the building user cannot see and marks fields read-only that are read-only for that user. A mirror built by a user who could not see `Opportunity.IsPrivate` lacked it, so `validate` reported false errors. Step 3 marked every project describe partial. Recordings and a deployed class settled it:

- **Classes compile against the org's schema, not the user's.** A class that reads and writes a field no profile can see deploys and runs.
- **Anonymous Apex compiles as the running user.** The same field gives `Field does not exist: Hidden__c on Sb_Parent__c` (case sobjects/041). Fields the API never shows (`Opportunity.IqScore`, `User.PasswordSha256`) give `Variable does not exist` even for an administrator (047, 048).
- `Field is not writeable` comes from the field's definition: formula (036, 037), auto number (038), roll-up summary (039). A master-detail field is createable, so it may be assigned (040).
- `put` checks at runtime what assignment checks at compile time: `SObjectException: Field CreatedDate is not editable` (042, 043, 046) and `Illegal assignment from Integer to String` (045). It converts numbers to the field's type: an Integer put in a currency field is a Decimal (044).

So the mirror lists what classes see (format 3, docs/adr/0008):

- The Tooling API's **EntityParticle** is not filtered by field-level security. Fields only it lists are added to the object, marked **hidden**. A field counts as writeable when the describe or EntityParticle says so. EntityParticle alone is not enough: it says `User.FirstName` is not createable, which the administrator's describe and the org's compiler contradict.
- The checker treats hidden fields as present in classes and absent in anonymous Apex, which compiles as the user who built the mirror. A field EntityParticle lists that no Apex can use (`IqScore`) is accepted in classes. That is a missed error, not a false one.
- `orgTypes(project)` no longer marks describes partial. Field names and writability are checked for projects. An object whose particles could not be read stays partial.
- Source cannot know the platform's child relationships (`ContentDocumentLinks`, `Histories`), so an object only in source has **partialChildren**: a name after a dot that is no field may be one. Source objects also gain the fields the platform adds: `RecordTypeId` with record types, `SetupOwnerId` on hierarchy custom settings, and the Activity fields on Task and Event.
- The project's source objects add their fields and child relationships to the mirror's objects, because the project is often ahead of the org (docs/adr/0009).
- The conformance cases use two custom objects deployed to the scratch org from `packages/conformance/org/`. Their permission set leaves `Sb_Parent__c.Hidden__c` without access.

## Considered options

- **A `SObject` tag in `Value`.** This would give faster field access, but SObjects need everything `Ref` already has: collections, casts, `instanceof`, `equals` and `hashCode` dispatch. That would mean a second code path for each of them.
- **One native class per SObject type, built from the mirror.** It is not needed: every SObject has the same methods, and casts need only the type name. Over a thousand classes would also be registered for every run.
- **The fields in `ApexObject.fields`.** That map is for user-declared fields and prints in a different format. The describe and the parent records would still need a native slot.
- **Trust the describe's fields for projects.** It reported false errors, which breaks soundness (docs/adr/0006).
- **Mark every project describe partial** (step 3). It is sound, but it misses every field typo and every write to a read-only field, which then fail only at deploy.
- **EntityParticle instead of the describe.** It lacks picklist values and child relationships, and its writability flags differ from the compiler's on User.
- **Treat hidden fields as missing everywhere.** Classes that use them would get false errors.

## Consequences

- Without a mirror, an SObject type is still a gap (`not implemented: new Account()`).
- At runtime, a field a partial describe does not list is a gap. So are child relationships (`acc.Contacts`), until SOQL fills them.
- Field types without a native class (Id, Date, Datetime) are unknown to the checker and are stored as written. Id values are not validated yet.
- Anonymous Apex is checked as the user who built the mirror. Run as another user, the org may see fewer fields.
- A field that field-level security makes read-only for the building user is writeable in the mirror. In anonymous Apex the org reports `Field is not writeable` for it; napex does not. Only the checker knows `hidden`: the runtime reads and writes hidden fields.
- From source, a lookup's parent relationship name is the field's name with `__r`. Its `<relationshipName>` names the child relationship on the parent object. The earlier source builder used it as the parent relationship name, which was wrong.
