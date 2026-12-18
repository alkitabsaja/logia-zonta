# Bundled Bible and dictionary assets

The KSL Bible and Indonesian Strong dictionary are from the project owner's [interlinear-bible repository](https://github.com/dennyhalim/interlinear-bible). The KSL New Testament tracks the current file revision; the dictionary was downloaded from revision [`bee152a2a537688f1b960b179ab77030b18bfe6f`](https://github.com/dennyhalim/interlinear-bible/commit/bee152a2a537688f1b960b179ab77030b18bfe6f).

## KSL New Testament

- Source file: [`exported/KSL.bbl.zip`](https://github.com/dennyhalim/interlinear-bible/blob/main/exported/KSL.bbl.zip)
- Module: Kitab Suci Literal - Alkitabiah.org, abbreviation KSL, version 1.0, dated 2026-12-15, Indonesian (`ind`)
- Contents: 27 New Testament books, Matthew through Revelation; 7,957 verses with Strong tags. The source file does not include the Old Testament.
- GitHub file revision: `1ef24cbed969a2adf0d6d2098db52f44220b35e6`
- SHA-256: `345ac9d781cc5d5ab49e16173f33829214951bff49033e85bbeb2b3bd7bd1e65`
- The source repository describes this Indonesian translation as a work in progress and does not specify a repository-level license. The module was supplied by the project owner for this app.

## Indonesian Strong dictionary

- Source file: `exported/id_strong.dct.mybible.zip`
- Module: Vox Antiqua Strong (`VA-Strong`), version 1.0, dated 2026-12-02.
- SHA-256: `5843ca1707e5013b50168bf6cd7c68d24e1d09a4b9be4721fe3c6735b709c4d3`
- The module metadata credits STEPBible TBESG/TBESH data under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); glosses are translated into Indonesian. MySword format documentation: https://www.mysword.info/modules-format.

## TSKe cross-references

- Source file: [tske.cmt.mybible.zip](https://github.com/dennyhalim/interlinear-bible/blob/main/sources/tske.cmt.mybible.zip)
- Bundled file: tske-nt.cmt.mybible.zip, a ZIP containing an unencrypted SQLite MySword commentary module. It retains only commentary rows for New Testament books 40–66, which are present in the bundled KSL edition. The embedded Details table retains the module's full license and copyright notice.
- Module: TSKe, The Treasury of Scripture Knowledge, enhanced, version 1.2, author metadata Timothy S. Morton, English. The source module identifies the original TSK as public domain and TSKe as a derivative work by Timothy S. Morton, copyright 2010–2014, BibleAnalyzer.com, all rights reserved, distributed under its free and open distribution terms. The notice is retained in the module and it can be downloaded free from Study mode.
- Source archive SHA-256: 98cdbd740152b9360fdfebb80ee4021447cffceac31ded52b2b76b0700da04df
- Bundled New Testament module SHA-256: dba401067352e024b6044df2cafef9e7ead363c4e38860a07980b53129778370
