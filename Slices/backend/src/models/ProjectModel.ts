import { Schema, model, Document } from 'mongoose';

export interface SlideContentItem {
  title?: string | undefined;
  text?: string | undefined;
  imageUrl?: string | undefined;
}

export interface SlideItem {
  id: string;
  projectId: string;
  type: 'title' | 'content';
  layout: 'Title' | 'TextOnly' | 'ImageOnly' | 'TextAndImage';
  content: SlideContentItem;
  order: number;
}

export interface ProjectDoc extends Document {
  _id: string;
  name: string;
  author: string;
  topic: string;
  slides: SlideItem[];
  createdAt: string;
}

const SlideContentSchema = new Schema<SlideContentItem>(
  {
    title: { type: String, default: '' },
    text: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const SlideSchema = new Schema<SlideItem>(
  {
    id: { type: String, required: true },
    projectId: { type: String, required: true },
    type: { type: String, enum: ['title', 'content'], required: true },
    layout: {
      type: String,
      enum: ['Title', 'TextOnly', 'ImageOnly', 'TextAndImage'],
      required: true,
    },
    content: { type: SlideContentSchema, default: () => ({}) },
    order: { type: Number, required: true },
  },
  { _id: false }
);

const ProjectSchema = new Schema<ProjectDoc>(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    author: { type: String, default: '' },
    topic: { type: String, default: '' },
    slides: { type: [SlideSchema], default: [] },
    createdAt: { type: String, required: true },
  },
  {
    versionKey: false,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  }
);

export const ProjectModel = model<ProjectDoc>('Project', ProjectSchema);