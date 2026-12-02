import {
  CreationOptional,
  DataTypes,
  ForeignKey,
  InferAttributes,
  InferCreationAttributes,
  Model,
} from 'sequelize';
import { sequelize } from '../config/database';
import { User } from './User';

export class Note extends Model<InferAttributes<Note>, InferCreationAttributes<Note>> {
  declare id: CreationOptional<number>;
  declare userId: ForeignKey<User['id']>;
  declare title: string;
  /** Rich text content stored as sanitized HTML. */
  declare content: string;
  declare pinned: CreationOptional<boolean>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;
}

Note.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    // LONGTEXT on MySQL; other dialects have no length options for TEXT.
    content: {
      type: sequelize.getDialect() === 'mysql' ? DataTypes.TEXT('long') : DataTypes.TEXT,
      allowNull: false,
      defaultValue: '',
    },
    pinned: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    createdAt: { type: DataTypes.DATE, field: 'created_at' },
    updatedAt: { type: DataTypes.DATE, field: 'updated_at' },
  },
  {
    sequelize,
    tableName: 'notes',
    modelName: 'Note',
    indexes: [{ fields: ['user_id', 'updated_at'] }],
  },
);

User.hasMany(Note, { foreignKey: { name: 'userId', field: 'user_id', allowNull: false }, onDelete: 'CASCADE' });
Note.belongsTo(User, { foreignKey: { name: 'userId', field: 'user_id', allowNull: false } });

export interface NoteDto {
  id: number;
  title: string;
  content: string;
  pinned: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const toNoteDto = (note: Note): NoteDto => ({
  id: note.id,
  title: note.title,
  content: note.content,
  pinned: note.pinned,
  createdAt: note.createdAt,
  updatedAt: note.updatedAt,
});
