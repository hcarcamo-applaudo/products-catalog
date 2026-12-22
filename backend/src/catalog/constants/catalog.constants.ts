export const catalogCsvHeader = [
  'Id', 'UpcDescription', 'UpcCode', 'CategoryCode', 'SubCategoryCode',
  'DateAdded', 'UpdatedDate', 'AddedBy', 'ModifiedBy',
];

export const catalogFieldLengths = { upcDescription: 255, categoryCode: 3, subCategoryCode: 7 } as const;
