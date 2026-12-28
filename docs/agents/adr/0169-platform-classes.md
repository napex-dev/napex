# Small platform namespaces implement the recorded cases and refuse the rest

## Context

Blob, compression, XML, domain parsing and crypto each have org quirks that a library default would not reproduce.

## Decision

Each class reproduces the recorded behaviour over a real implementation, and unrecorded input raises a Gap (Gap `DomainCreator in an org whose domain is <domain>`).

## Consequences

Swapping in a generic library changes order, text and errors that tests can see.

## In the code

- `packages/apex/classes/src/encoding/blob.ts`, `pdfOf`: The PDF of the markup (docs/explanation/design/language.md): the org's own for plain text in blocks, the text on pages for the rest.
- `packages/apex/classes/src/encoding/blob.ts`, `pdfOf`: The org fails with "PDF generation failed.  Check the page markup is valid.", which Apex cannot catch.
- `packages/apex/classes/src/encoding/blob.ts`, `pdfOf`: The org draws those characters in this font where the markup names it, and puts the font in the file.
- `packages/apex/classes/src/encoding/blob.ts`, `register.instance.toString`: `String.valueOf` and `debug` print Blob\[n\]; the runtime special-cases them.
- `packages/apex/classes/src/encoding/compression.ts`, `readZip`: The entries of an archive, in the order a Java HashMap of their names iterates (cases compression/007, 008). Anything unreadable is the org's ZipException.
- `packages/apex/classes/src/encoding/compression.ts`, `instance.extract.impl`: The org dereferences the missing entry (case compression/003).
- `packages/apex/classes/src/encoding/crypto-cipher.ts`, `cipherArgs`: Any name holding `gcm`, in any letter case, takes no IV, and decrypt reads its IV header before it checks the name (case crypto/014).
- `packages/apex/classes/src/encoding/crypto.ts`, `macOf`: HmacSHA256 style names, with or without a dash before the SHA size (case tests/Tst_Q90Text).
- `packages/apex/classes/src/xml/dom-document.ts`, `Attr.declaration`: `xmlns` and `xmlns:p` declarations are written but are no attributes of the node.
- `packages/apex/classes/src/xml/dom-document.ts`, `domDocumentClasses.register`: A bare `Document` is the object (case types/202), so the class has no other name; the org spells its namespace in lower case (case types/200).
- `packages/apex/classes/src/xml/dom-document.ts`, `register.instance.getText`: The text of an element is its own text nodes run together, children's text not included.
- `packages/apex/classes/src/http/domain.ts`, `OTHER_ORG_SUFFIXES`: Salesforce domains the org parses but never as this org's (case domain/002).
- `packages/apex/classes/src/http/domain.ts`, `parse`: `name` or `name.pod`: more labels are the sandbox and develop forms, which are not hosted domains.
- `packages/apex/classes/src/http/domain.ts`, `myDomain`: The My Domain name and partition DomainCreator builds hostnames from, a scratch org's among them (case tests/Tst_Q90Text). Other forms are a Gap (Gap `DomainCreator in an org whose domain is <domain>`).
- `packages/apex/classes/src/http/domain.ts`, `statics.getVisualforceHostname.impl`: A package name of letters and digits, lowercased in the hostname (case tests/Tst_Q90Text).
- `packages/apex/classes/src/system/label.ts`, `OWN_LANGUAGE`: The codes `translationExists` answers true for on a label written in en_US with no translation, garbage such as `xx` and `english` among them; a code in neither this set nor `OTHER_LANGUAGE` is a Gap, for `get` too (cases labels/104-106).
