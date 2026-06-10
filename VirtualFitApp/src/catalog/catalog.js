export const catalog = [
  {
    id: "item1",
    name: "Black T-Shirt",
    type: "top",
    style: "Casual",
    color: "Black",
    thumbnail: require('../../assets/thumbnails/item1.png'),
    image: require('../../assets/clothing/item1.png')
  },
  {
    id: "item2",
    name: "Red T-Shirt",
    type: "top",
    style: "Casual",
    color: "Red",
    thumbnail: require('../../assets/thumbnails/item2.png'),
    image: require('../../assets/clothing/item2.png')
  }
];

export const getCatalog = () => {
  return catalog;
};

export const getClothingAsset = (itemId) => {
  const item = catalog.find((c) => c.id === itemId);
  return item ? item.image : null;
};
